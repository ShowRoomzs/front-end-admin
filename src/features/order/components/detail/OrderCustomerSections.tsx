import { CopyButton } from "@/common/components/Panel/CopyButton";
import { KvList, KvRow } from "@/common/components/Panel/PanelSide";
import { TEXT_OVER } from "@/common/components/Panel/panelStyle";
import {
  DetailSection,
  PanelLink,
  QuoteBox,
} from "@/common/components/Panel/StatusBlocks";
import { formatEventTime } from "@/common/utils/dueText";
import { claimDetailPath } from "@/features/claim/constants/params";
import type { InquiryDetail } from "@/features/inquiry/types/inquiry";
import { TwoColumns } from "@/features/order/components/shared/detailParts";
import { PAYMENT_STATUS_LABEL } from "@/features/order/constants/labels";
import { consumerPath, inquiryPath } from "@/features/order/constants/params";
import { firstMessage } from "@/features/order/hooks/useOrderInquiries";
import type { AdminOrderDetail } from "@/features/order/types";
import { formatFullDateTime, formatWon } from "@/features/order/utils/format";

/** 받는 곳 | 결제 */
export function RecipientAndPayment(props: { detail: AdminOrderDetail }) {
  const { recipient, payment, consumer, additionalPayments } = props.detail;
  return (
    <TwoColumns>
      <DetailSection title="받는 곳">
        <KvList labelWidth={92}>
          <KvRow label="받는 사람">{recipient.name}</KvRow>
          <KvRow label="연락처">
            {recipient.phone}
            <CopyButton text={recipient.phone} />
          </KvRow>
          <KvRow label="주소">
            ({recipient.zipCode}) {recipient.address} {recipient.detailAddress}
          </KvRow>
          <KvRow label="배송 메모">{recipient.memo || "없음"}</KvRow>
          <KvRow label="소비자">
            {consumer.name && `${consumer.name} `}
            <PanelLink to={consumerPath(consumer.userId)}>
              소비자 상세
            </PanelLink>
          </KvRow>
        </KvList>
      </DetailSection>
      <DetailSection title="결제">
        {payment ? (
          <KvList labelWidth={92}>
            <KvRow label="결제 금액">{formatWon(payment.amount)}</KvRow>
            <KvRow label="결제수단">{payment.methodLabel}</KvRow>
            <KvRow label="결제 일시">
              {formatFullDateTime(payment.paidAt)}
            </KvRow>
            <KvRow label="결제번호">
              {payment.paymentId}
              <CopyButton text={payment.paymentId} />
            </KvRow>
            <KvRow label="취소 가능 잔액">
              {formatWon(payment.amount - payment.cancelledAmount)}
            </KvRow>
            <KvRow label="결제 상태">
              {PAYMENT_STATUS_LABEL[payment.status] ?? payment.status}
              {payment.status === "PAID" &&
                payment.cancelledAmount > 0 &&
                ` · ${formatWon(payment.cancelledAmount)} 취소`}
            </KvRow>
            {additionalPayments.map((extra) => (
              <KvRow key={extra.chargeId} label="추가 결제">
                {extra.typeLabel} {formatWon(extra.amount)} ·{" "}
                {extra.statusLabel}
                <span className="block text-[12px] text-sz-n-600">
                  <PanelLink to={claimDetailPath(extra.claimId)}>
                    {extra.claimNumber}
                  </PanelLink>{" "}
                  · {extra.methodLabel}
                  {extra.paidAt && ` · ${formatEventTime(extra.paidAt)}`}
                </span>
                {extra.pgTxId && (
                  <span className="block text-[12px] text-sz-n-600">
                    PG 거래번호 {extra.pgTxId}
                    <CopyButton text={extra.pgTxId} />
                  </span>
                )}
              </KvRow>
            ))}
          </KvList>
        ) : (
          <p className="text-[13px] text-sz-n-600">결제 정보가 없습니다</p>
        )}
      </DetailSection>
    </TwoColumns>
  );
}

/** 이 주문의 문의 — 답변을 기다리는 문의는 글까지 보인다. 답은 1:1 문의에서 한다 */
export function OrderInquiries(props: {
  detail: AdminOrderDetail;
  inquiries: Map<number, InquiryDetail>;
}) {
  const { detail, inquiries } = props;
  if (detail.inquiries.length === 0) return null;
  return (
    <DetailSection title={`이 주문의 문의 ${detail.inquiries.length}건`}>
      {detail.inquiries.map((row) => {
        const inquiry = inquiries.get(row.inquiryId);
        const message = firstMessage(inquiry);
        const photoCount = message?.imageUrls?.length ?? 0;
        return (
          <div key={row.inquiryId} className="mb-3 last:mb-0">
            <p className="mb-1 flex items-baseline gap-3 text-[13px] leading-6 text-sz-n-600">
              <PanelLink to={inquiryPath(row.inquiryId)}>
                {inquiry?.inquiryNumber ?? `1:1 문의 #${row.inquiryId}`}
              </PanelLink>
              <span>
                {row.typeLabel}
                {photoCount > 0 && ` · 사진 ${photoCount}장`}
              </span>
              <span
                className={
                  !row.answered && inquiry?.slaExceeded ? TEXT_OVER : undefined
                }
              >
                {row.answered
                  ? "답변 완료"
                  : inquiry?.slaExceeded
                    ? "답변 기한 지남"
                    : "답변 대기"}
              </span>
              <span className="ml-auto text-[12px] tabular-nums">
                {formatEventTime(row.createdAt)}
              </span>
            </p>
            {!row.answered && message && <QuoteBox>{message.content}</QuoteBox>}
          </div>
        );
      })}
    </DetailSection>
  );
}
