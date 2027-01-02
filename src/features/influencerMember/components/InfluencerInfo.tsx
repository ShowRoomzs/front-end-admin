import { withholdingRateOf } from "@/common/utils/withholding";
import {
  count,
  displayUrl,
  eventDate,
  eventMonthDay,
  withdrawnBusinessNote,
} from "@/features/memberShared/utils/format";
import { CopyButton } from "@/common/components/Panel/CopyButton";
import {
  InfoArea,
  InfoGroup,
  InfoRow,
} from "@/common/components/Panel/DetailBlocks";
import { LINK_CLASS } from "@/common/components/Panel/panelStyle";
import { BirthdayRow } from "@/features/influencerMember/components/BirthdayRow";
import {
  GENERAL_POST_PATH,
  GROUP_BUY_PATH,
} from "@/features/influencerMember/constants/params";
import { TAX_TYPE_LABELS } from "@/features/influencerMember/constants/taxType";
import type {
  AdminCreatorBusiness,
  AdminCreatorDetail,
  AdminCreatorOverview,
  SettlementEvidenceType,
} from "@/features/influencerMember/types";
import { creatorName } from "@/features/influencerMember/utils/view";
import { CHANGE_REQUEST_PATH } from "@/features/memberShared/utils/related";
import { Fragment } from "react";
import { Link } from "react-router-dom";

/** 쇼룸 주소의 앞부분 — 서버 `app.base-url`과 같다 */
const SHOWROOM_HOST = "m.showroomz.co.kr";

const PAY_METHOD: Record<SettlementEvidenceType, [string, string]> = {
  TAX_INVOICE: ["세금계산서", "리워드에 부가세 포함"],
  CASH_RECEIPT: ["현금영수증", ""],
  // 세율은 서버 글(`withholdingLabel`)에 적힌 것을 앞에 붙인다
  WITHHOLDING: ["원천징수", "사업소득"],
};

/** 사업자는 과세유형을 확인해야 증빙이 정해진다 */
function PayMethod({ business }: { business: AdminCreatorBusiness }) {
  if (
    business.businessType === "BUSINESS" &&
    business.taxTypeStatus &&
    business.taxTypeStatus !== "VERIFIED"
  ) {
    return <>과세유형을 확인하면 정해집니다</>;
  }
  const evidence =
    business.evidenceType ??
    (business.withholdingType === "WITHHOLDING_3_3"
      ? "WITHHOLDING"
      : business.withholdingType);
  if (!evidence) return <>—</>;
  const [label, note] = PAY_METHOD[evidence];
  return (
    <>
      {evidence === "WITHHOLDING" &&
        `${withholdingRateOf(business.withholdingLabel)} `}
      {label} {note && <small>{note}</small>}
    </>
  );
}

function taxTypeNote(business: AdminCreatorBusiness) {
  if (business.taxTypeStatus === "PENDING") return "확인 전";
  return business.taxTypeVerifiedAt
    ? `${eventMonthDay(business.taxTypeVerifiedAt)} 홈택스 확인`
    : null;
}

/** 상세 왼쪽 아래 — 쇼룸 활동 · 본인확인 · 사업자 · 정산 정보(시안 18) */
export function InfluencerInfo(props: {
  detail: AdminCreatorDetail;
  activity: AdminCreatorOverview["activity"] | undefined;
}) {
  const { detail, activity } = props;
  const { basic, business, identity, settlementAccount } = detail;
  const isWithdrawn = detail.status === "WITHDRAWN";
  const isBusiness = business.businessType === "BUSINESS";
  const change = settlementAccount.pendingBusinessTypeChange;
  const address = basic.showroomUrl
    ? displayUrl(basic.showroomUrl)
    : // 탈퇴하면 서버가 링크는 비우고 주소만 준다
      basic.showroomAddress && `${SHOWROOM_HOST}/@${basic.showroomAddress}`;
  const account = [settlementAccount.bankName, settlementAccount.accountNumber]
    .filter(Boolean)
    .join(" ");
  const taxNote = taxTypeNote(business);

  const showroom = (
    <InfoGroup title="쇼룸 활동">
      <InfoRow label="공구 게시물">
        {count(activity?.groupBuyPostCount)}건{" "}
        <small>
          검토 반려 {count(activity?.reviewRejectCount)} · 노출 중지{" "}
          {count(activity?.exposureSuspendedCount)}
        </small>
        {!isWithdrawn && (
          <Link
            to={`${GROUP_BUY_PATH}?keyword=${encodeURIComponent(creatorName(detail))}`}
            className={`${LINK_CLASS} ml-2 whitespace-nowrap text-[12px]`}
          >
            모두 보기 ↗
          </Link>
        )}
      </InfoRow>
      <InfoRow label="일반 게시물">
        {count(activity?.generalPostCount)}건
        {!isWithdrawn && (
          <Link
            to={`${GENERAL_POST_PATH}?showroomId=${detail.creatorId}`}
            className={`${LINK_CLASS} ml-2 whitespace-nowrap text-[12px]`}
          >
            모두 보기 ↗
          </Link>
        )}
      </InfoRow>
      <InfoRow label="쇼룸 팔로워">{count(activity?.followerCount)}명</InfoRow>
      <InfoRow label="쇼룸 주소">
        <span className="[overflow-wrap:anywhere]">
          {/* 길면 글자 중간이 아니라 「/」 뒤에서 줄을 바꾼다 */}
          {address
            ? address.split("/").map((part, index) => (
                <Fragment key={index}>
                  {index > 0 && (
                    <>
                      /<wbr />
                    </>
                  )}
                  {part}
                </Fragment>
              ))
            : "—"}
        </span>
        {isWithdrawn && <small> 비공개</small>}
      </InfoRow>
    </InfoGroup>
  );

  if (isWithdrawn) {
    return (
      <InfoArea>
        <section className="pb-2.5">
          <h3 className="pb-0.5 pt-3 text-[13px] font-semibold leading-6 text-sz-n-900">
            사업자 · 정산 정보
          </h3>
          <p className="py-1 text-[13px] leading-5 text-sz-n-700">
            {withdrawnBusinessNote(detail.retention)}
          </p>
        </section>
        {showroom}
      </InfoArea>
    );
  }

  return (
    <InfoArea>
      {showroom}

      <InfoGroup title="본인확인">
        <BirthdayRow detail={detail} />
        <InfoRow label="본인확인일">
          {eventDate(identity.firstVerifiedAt)}
        </InfoRow>
      </InfoGroup>

      <InfoGroup
        title="사업자 정보"
        action={
          change && (
            <Link
              to={`${CHANGE_REQUEST_PATH}/${change.changeRequestId}`}
              className={LINK_CLASS}
            >
              변경 요청 1건 ↗
            </Link>
          )
        }
      >
        {isBusiness ? (
          <>
            <InfoRow label="사업자 구분">
              {business.businessTypeLabel ?? "사업자"}
            </InfoRow>
            <InfoRow label="과세유형">
              {business.taxType ? TAX_TYPE_LABELS[business.taxType] : "—"}
              {taxNote && <small> {taxNote}</small>}
            </InfoRow>
            <InfoRow label="사업자등록번호">
              {business.businessRegistrationNumber ?? "—"}
              {business.businessRegistrationNumber && (
                <CopyButton text={business.businessRegistrationNumber} />
              )}
            </InfoRow>
            <InfoRow label="사업자등록증">
              {business.businessLicenseImageUrl ? (
                <a
                  href={business.businessLicenseImageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={LINK_CLASS}
                >
                  보기 ↗
                </a>
              ) : (
                "없음"
              )}
            </InfoRow>
          </>
        ) : (
          <>
            <InfoRow label="사업자 구분">
              {business.businessType ? "비사업자" : "—"}
            </InfoRow>
            <InfoRow label="주민등록번호">
              {business.residentNumberRegistered ? (
                <>
                  등록됨 <small>화면에 보이지 않음</small>
                </>
              ) : (
                "등록 안 됨"
              )}
            </InfoRow>
          </>
        )}
      </InfoGroup>

      <InfoGroup title="정산 정보">
        <InfoRow label="계좌">{account || "—"}</InfoRow>
        <InfoRow label="예금주">
          {settlementAccount.accountHolder ?? "—"}
        </InfoRow>
        <InfoRow label="지급 방식">
          <PayMethod business={business} />
        </InfoRow>
      </InfoGroup>
    </InfoArea>
  );
}
