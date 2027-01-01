import {
  displayUrl,
  eventMonthDay,
  externalHref,
  withdrawnBusinessNote,
  won,
} from "@/features/memberShared/utils/format";
import { CopyButton } from "@/common/components/Panel/CopyButton";
import {
  InfoArea,
  InfoGroup,
  InfoRow,
} from "@/common/components/Panel/DetailBlocks";
import { LINK_CLASS } from "@/common/components/Panel/panelStyle";
import type {
  AdminBrandDeliveryPolicy,
  AdminBrandDetail,
} from "@/features/brandMember/types";
import { CHANGE_REQUEST_PATH } from "@/features/memberShared/utils/related";
import { Link } from "react-router-dom";

function Delivery({ policy }: { policy: AdminBrandDeliveryPolicy }) {
  const { shipLeadLastChange: change, returnAddress } = policy;
  const address = [returnAddress?.address, returnAddress?.detailAddress]
    .filter(Boolean)
    .join(", ");
  const extras = [policy.jejuSurcharge, policy.remoteAreaSurcharge];

  return (
    <InfoGroup title="배송 · 반품">
      <InfoRow label="배송비">
        {policy.defaultDeliveryFee === 0
          ? "무료"
          : won(policy.defaultDeliveryFee)}
        {!!policy.freeShippingThreshold && !!policy.defaultDeliveryFee && (
          <small> {won(policy.freeShippingThreshold)} 이상 무료</small>
        )}
      </InfoRow>
      <InfoRow label="제주 · 도서산간">
        {extras.every((fee) => fee === null)
          ? "—"
          : `${extras.map((fee) => won(fee ?? 0)).join(" · ")} 추가`}
      </InfoRow>
      <InfoRow label="발송 기한">
        공구 종료 후 {policy.shipLeadBusinessDays}영업일
        {change && change.previousDays !== null && (
          <small>
            {" "}
            {eventMonthDay(change.changedAt)} 전에는 {change.previousDays}영업일
          </small>
        )}
      </InfoRow>
      <InfoRow label="반품 받는 곳">{address || "—"}</InfoRow>
    </InfoGroup>
  );
}

/** 상세 왼쪽 아래 — 사업자 · 정산 · 배송 · 브랜드 정보(시안 15) */
export function BrandInfo({ detail }: { detail: AdminBrandDetail }) {
  const { basicInfo, businessInfo, settlementInfo, deliveryPolicy } = detail;

  if (detail.memberStatus === "WITHDRAWN") {
    return (
      <InfoArea>
        <section className="pb-2.5">
          <h3 className="pb-0.5 pt-3 text-[13px] font-semibold leading-6 text-sz-n-900">
            사업자 · 정산 정보
          </h3>
          <p className="py-1 text-[13px] leading-5 text-sz-n-600">
            {withdrawnBusinessNote(detail.retention)}
          </p>
        </section>
        {deliveryPolicy && <Delivery policy={deliveryPolicy} />}
      </InfoArea>
    );
  }

  const { selling, soldOut } = detail.operations.products;
  const accountRequests = settlementInfo.pendingChangeRequests.filter(
    (request) => request.type === "SETTLEMENT_ACCOUNT"
  );
  const account = [settlementInfo.bankName, settlementInfo.maskedAccountNumber]
    .filter(Boolean)
    .join(" ");
  const businessNumber = businessInfo.businessRegistrationNumber;

  return (
    <InfoArea>
      <InfoGroup title="사업자 정보">
        <InfoRow label="상호">{businessInfo.companyName ?? "—"}</InfoRow>
        <InfoRow label="사업자 구분">
          {businessInfo.businessType ?? "—"}
        </InfoRow>
        <InfoRow label="대표자">
          {businessInfo.representativeName ?? "—"}
          {businessInfo.representativeBirthday && (
            <small> {businessInfo.representativeBirthday}</small>
          )}
        </InfoRow>
        <InfoRow label="사업자등록번호">
          {businessNumber ?? "—"}
          {businessNumber && <CopyButton text={businessNumber} />}
        </InfoRow>
        <InfoRow label="통신판매업">
          {businessInfo.mailOrderRegNumber ?? "—"}
        </InfoRow>
        <InfoRow label="주소">{businessInfo.businessAddress ?? "—"}</InfoRow>
      </InfoGroup>

      <InfoGroup
        title="정산 정보"
        action={
          accountRequests.length > 0 && (
            <Link
              to={`${CHANGE_REQUEST_PATH}/${accountRequests[0].requestId}`}
              className={LINK_CLASS}
            >
              계좌 변경 요청 {accountRequests.length}건 ↗
            </Link>
          )
        }
      >
        <InfoRow label="계좌">{account || "—"}</InfoRow>
        <InfoRow label="예금주">{settlementInfo.accountHolder ?? "—"}</InfoRow>
        <InfoRow label="세금계산서">
          {settlementInfo.taxEmail ?? "—"}
          {settlementInfo.taxEmail && (
            <CopyButton text={settlementInfo.taxEmail} />
          )}
        </InfoRow>
      </InfoGroup>

      {deliveryPolicy && <Delivery policy={deliveryPolicy} />}

      <InfoGroup title="브랜드 정보">
        <InfoRow label="사이트">
          {basicInfo.siteUrl ? (
            <a
              href={externalHref(basicInfo.siteUrl)}
              target="_blank"
              rel="noreferrer"
              className={LINK_CLASS}
            >
              {displayUrl(basicInfo.siteUrl)} ↗
            </a>
          ) : (
            "없음"
          )}
        </InfoRow>
        <InfoRow label="상품">
          판매 중 {selling.toLocaleString()} · 품절 {soldOut.toLocaleString()}
          <Link
            to={`/product/list?keyword=${encodeURIComponent(detail.brandName)}`}
            className={`${LINK_CLASS} ml-2 text-[12px]`}
          >
            모두 보기 ↗
          </Link>
        </InfoRow>
        <InfoRow label="소개" full>
          {basicInfo.introduction || "없음"}
        </InfoRow>
      </InfoGroup>
    </InfoArea>
  );
}
