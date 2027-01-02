import { withParticle } from "@/common/utils/particle";
import { withholdingRateOf } from "@/common/utils/withholding";
import type { ChangeRequestDetailInfo } from "@/features/changeRequest/services/changeRequestService";
import {
  findRow,
  formatBirthday,
  splitTaxType,
} from "@/features/changeRequest/utils/values";
import { withSubjectParticle } from "@/features/thread/utils/format";
import type { ReactNode } from "react";

/** 이미 확정됐지만 아직 지급하지 않은 정산 — 없으면 문장을 뺀다 */
function retainedSentence(detail: ChangeRequestDetailInfo) {
  const retained = detail.approvalImpact?.retainedSettlements ?? [];
  if (retained.length === 0) {
    return "";
  }
  const numbers = retained.map((item) => item.settlementNumber).join(", ");
  return ` 이미 확정된 정산 ${retained.length}건(${numbers})은 그대로 지급합니다.`;
}

/** 과세유형이 바뀌어도 이미 확정된 정산의 증빙은 그대로다 */
function keptEvidenceSentence(detail: ChangeRequestDetailInfo, kept: string) {
  const retained = detail.approvalImpact?.retainedSettlements ?? [];
  const numbers = retained.map((item) => item.settlementNumber).join(", ");
  return retained.length > 0
    ? ` 이미 확정된 정산 ${retained.length}건(${numbers})은 ${kept} 그대로입니다.`
    : "";
}

/** 지금 계좌가 상호 명의라 비사업자가 되면 지급이 멈춘다 */
export function getHoldSentence(detail: ChangeRequestDetailInfo) {
  return detail.approvalImpact?.accountChangeRequired
    ? "본인 이름 계좌로 바꿀 때까지 새 정산의 지급이 보류됩니다."
    : null;
}

/** 서버가 「지급 방식」 줄에 적어 주는 세율(「원천징수 2.2%」). 없으면 지금 세율 */
function getWithholdingRate(detail: ChangeRequestDetailInfo) {
  const label = findRow(detail, "PAYOUT_METHOD")?.requestedValue;
  return withholdingRateOf(label);
}

/** 「승인하면」 — 승인 창에서도 같은 문장을 한 번 더 보여 준다 */
export function getApprovalEffect(detail: ChangeRequestDetailInfo): string {
  switch (detail.type) {
    case "BUSINESS_INFO": {
      if (!findRow(detail, "BUSINESS_TYPE")?.changed) {
        return "바로 브랜드 정보에 반영됩니다. 앞으로 발행하는 세금계산서에도 바뀐 내용이 들어갑니다.";
      }
      const target = findRow(detail, "MAIL_ORDER_REG_NUMBER")?.changed
        ? "사업자 구분과 통신판매업 신고번호가"
        : "사업자 구분이";
      return `${target} 바로 바뀝니다. 정산 금액과 지급일은 그대로입니다.`;
    }
    case "SETTLEMENT_ACCOUNT":
      return "이미 확정된 정산은 지금 계좌로 지급하고, 다음 정산부터 새 계좌로 지급합니다.";
    case "CREATOR_ACCOUNT":
      return "지급 요청이 이미 나간 정산은 지금 계좌로 지급하고, 다음 지급부터 새 계좌로 지급합니다.";
    case "TO_BUSINESS": {
      const { note } = splitTaxType(
        findRow(detail, "CREATOR_TAX_TYPE")?.requestedValue
      );
      const evidence = note?.includes("불가")
        ? "지출증빙용 현금영수증을"
        : "세금계산서를";
      return `승인 뒤 확정되는 정산부터 원천징수 없이 지급하고, 인플루언서가 브랜드에 ${evidence} 발행합니다.${retainedSentence(detail)}`;
    }
    case "TO_INDIVIDUAL": {
      const hold = getHoldSentence(detail);
      return `승인 뒤 확정되는 정산부터 ${getWithholdingRate(detail)}를 원천징수합니다.${hold ? ` 지금 계좌는 상호 명의라, ${hold}` : ""}${retainedSentence(detail)}`;
    }
    case "CREATOR_TAX_TYPE": {
      const row = findRow(detail, "EVIDENCE_TYPE");
      const toReceipt = !!row?.requestedValue?.includes("현금영수증");
      const fromReceipt = !!row?.currentValue?.includes("현금영수증");
      if (row?.currentValue && toReceipt === fromReceipt) {
        return `승인 뒤 확정되는 정산부터 새 과세유형을 적용합니다. 정산 증빙은 ${toReceipt ? "지출증빙용 현금영수증" : "세금계산서"} 그대로입니다.`;
      }
      return toReceipt
        ? "승인 뒤 확정되는 정산부터 세금계산서 대신 지출증빙용 현금영수증을 받습니다." +
            keptEvidenceSentence(detail, "세금계산서")
        : `승인 뒤 확정되는 정산부터 ${row?.currentValue ? "지출증빙용 현금영수증 대신 " : ""}세금계산서를 받습니다.` +
            keptEvidenceSentence(
              detail,
              row?.currentValue ? "현금영수증" : "지금 증빙"
            );
    }
    default:
      return "바뀌는 값이 바로 반영됩니다.";
  }
}

/** 등록번호로 홈택스를 확인하는 요청인가 */
export function needsHometax(detail: ChangeRequestDetailInfo) {
  return (
    detail.type === "TO_BUSINESS" ||
    detail.type === "TO_INDIVIDUAL" ||
    detail.type === "CREATOR_TAX_TYPE" ||
    !!findRow(detail, "BUSINESS_TYPE")?.changed
  );
}

function accountHolderRule(businessType: string | null | undefined) {
  if (businessType?.includes("법인")) {
    return "법인사업자는 법인 명의 계좌만 쓸 수 있습니다.";
  }
  return businessType
    ? "개인사업자는 대표자 이름도 쓸 수 있습니다."
    : "개인사업자는 대표자 이름도 쓸 수 있고, 법인사업자는 법인 명의 계좌만 쓸 수 있습니다.";
}

/** 「확인할 것」 — 서류 · 홈택스와 비교할 것만 */
export function getChecks(
  detail: ChangeRequestDetailInfo,
  /** 브랜드 회원 상세의 「사업자 구분」 — 모르면 두 경우를 함께 적는다 */
  businessType?: string | null
): Array<ReactNode> {
  switch (detail.type) {
    case "BUSINESS_INFO":
      return getBusinessInfoChecks(detail);
    case "SETTLEMENT_ACCOUNT":
      return [
        <>
          통장 사본의 <b>은행 · 계좌번호 · 예금주</b>가 바뀌는 값과 같은지
        </>,
        <>
          예금주가 <b>{detail.holderCheck?.companyName ?? "등록된 상호"}</b>
          인지. {accountHolderRule(businessType)}
        </>,
      ];
    case "CREATOR_ACCOUNT":
      return [
        <>
          통장 사본의 <b>은행 · 계좌번호 · 예금주</b>가 바뀌는 값과 같은지
        </>,
        <>
          예금주가 <b>{detail.holderCheck?.currentHolder ?? "본인"}</b>
          (본인인증 이름)인지. 개인사업자는 상호도 쓸 수 있습니다.
        </>,
      ];
    case "TO_BUSINESS": {
      const { name, note } = splitTaxType(
        findRow(detail, "CREATOR_TAX_TYPE")?.requestedValue
      );
      return [
        <>
          등록증의 대표자가 <b>{detail.holderCheck?.currentHolder ?? "본인"}</b>
          (본인인증 이름)이고, 등록번호가 바뀌는 값과 같은지
        </>,
        name ? (
          <>
            홈택스에서 <b>영업 중</b>이고 <b>{name}</b>
            {note && `(${note})`}로 나오는지
          </>
        ) : (
          <>
            홈택스에서 <b>영업 중</b>으로 나오는지
          </>
        ),
      ];
    }
    case "TO_INDIVIDUAL": {
      const birthday = formatBirthday(
        detail.compareItems?.find((item) => item.key === "BIRTHDAY")?.value
      );
      return [
        <>
          증명원의 성명과 생년월일이{" "}
          <b>
            {[detail.holderCheck?.currentHolder, birthday]
              .filter(Boolean)
              .join(" · ") || "본인"}
          </b>
          (본인인증 정보)와 같은지
        </>,
        <>
          폐업일이 요청일보다 앞이고, 홈택스에서도 <b>폐업</b>으로 나오는지.
          사업자가 살아 있으면 반려합니다.
        </>,
      ];
    }
    case "CREATOR_TAX_TYPE": {
      const { name, note } = splitTaxType(
        findRow(detail, "CREATOR_TAX_TYPE")?.requestedValue
      );
      const notYet = "아직 바뀌지 않았으면 반려합니다.";
      const first = (
        <>
          홈택스에서 <b>{name}</b>로 나오는지{!note && `. ${notYet}`}
        </>
      );
      return note
        ? [
            first,
            <>
              <b>
                세금계산서를 발급할 수 {note.includes("불가") ? "없는" : "있는"}
              </b>{" "}
              {name}인지. {notYet}
            </>,
          ]
        : [first];
    }
    default:
      return [<>제출 서류의 값이 바뀌는 값과 같은지</>];
  }
}

function getBusinessInfoChecks(
  detail: ChangeRequestDetailInfo
): Array<ReactNode> {
  const changed = detail.diff.filter((row) => row.changed);
  const has = (key: string) => changed.some((row) => row.fieldKey === key);
  const isCorporation = !!findRow(
    detail,
    "BUSINESS_TYPE"
  )?.currentValue?.includes("법인");
  // 생년월일은 개인사업자 등록증에만 적혀 있다
  const skipsBirthdate = isCorporation && has("REPRESENTATIVE_BIRTHDATE");
  const labels = changed
    .filter(
      (row) =>
        // 신고번호는 사업자등록증이 아니라 신고증에 있다
        row.fieldKey !== "MAIL_ORDER_REG_NUMBER" &&
        !(skipsBirthdate && row.fieldKey === "REPRESENTATIVE_BIRTHDATE")
    )
    .map((row) =>
      row.fieldKey === "BUSINESS_TYPE"
        ? "과세유형"
        : row.fieldKey === "COMPANY_NAME"
          ? "상호"
          : row.fieldKey === "BUSINESS_ADDRESS"
            ? "주소"
            : row.label
    );
  const birthdateNote = "생년월일은 법인 등록증에 없어 비교하지 않습니다.";

  const joined = labels.join(" · ");
  const first = has("MAIL_ORDER_REG_NUMBER") ? (
    <>
      {joined && `등록증의 ${joined}${withParticle(joined)} `}신고증의{" "}
      <b>신고번호</b>가 바뀌는 값과 같은지
      {skipsBirthdate && `. ${birthdateNote}`}
    </>
  ) : labels.length > 0 ? (
    <>
      사업자등록증의 <b>{joined}</b>
      {withSubjectParticle(joined).slice(joined.length)} 바뀌는 값과 같은지
      {skipsBirthdate && `. ${birthdateNote}`}
    </>
  ) : (
    <>{birthdateNote}</>
  );

  if (has("BUSINESS_TYPE")) {
    return [
      first,
      <>
        홈택스에서도 <b>{findRow(detail, "BUSINESS_TYPE")?.requestedValue}</b>로
        나오는지. 아직 바뀌지 않았으면 반려합니다.
      </>,
    ];
  }
  return [
    first,
    <>
      사업자등록번호가{" "}
      <b>{findRow(detail, "BUSINESS_REG_NUMBER")?.currentValue ?? "—"}</b>{" "}
      그대로인지. 번호가 바뀌었으면 반려하고 새 입점 신청을 안내합니다.
    </>,
  ];
}
