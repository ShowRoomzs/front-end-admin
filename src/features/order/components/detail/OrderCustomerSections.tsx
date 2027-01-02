import { CopyButton } from "@/common/components/Panel/CopyButton";
import { DueLabel } from "@/common/components/Panel/DueText";
import { KvList, KvRow } from "@/common/components/Panel/PanelSide";
import { LINK_CLASS } from "@/common/components/Panel/panelStyle";
import {
  DetailSection,
  PanelLink,
  QuoteBox,
} from "@/common/components/Panel/StatusBlocks";
import { useBusinessHolidays } from "@/common/hooks/useDue";
import { formatEventTime } from "@/common/utils/dueText";
import { UnmaskModal } from "@/features/consumer/components/UnmaskModal";
import { formatCountdown } from "@/features/consumer/utils/view";
import { getAnswerDue } from "@/features/inquiry/utils/answerDue";
import {
  Note,
  TwoColumns,
} from "@/features/order/components/shared/detailParts";
import { PAYMENT_STATUS_LABEL } from "@/features/order/constants/labels";
import { consumerPath, inquiryPath } from "@/features/order/constants/params";
import { useGetInquiryDues } from "@/features/order/hooks/useOrderQueries";
import { useRecipientUnmask } from "@/features/order/hooks/useRecipientUnmask";
import type { AdminOrderDetail } from "@/features/order/types";
import { formatFullDateTime, formatWon } from "@/features/order/utils/format";
import { Fragment, useState } from "react";

/** 받는 곳 — 연락처 · 주소 · 배송 메모는 가려져 오고 최고관리자가 이유를 고르면 10분 동안 열린다 */
function RecipientSection(props: { detail: AdminOrderDetail }) {
  const { detail } = props;
  const { recipient, consumer } = detail;
  const session = useRecipientUnmask(detail);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { isOpen, isHidden } = session;
  const reason = detail.groups[0]?.history
    .filter((event) => event.eventType === "RECIPIENT_UNMASKED")
    .at(-1)?.detail;
  const address = [
    recipient.zipCode && `(${recipient.zipCode})`,
    recipient.address,
    recipient.detailAddress,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <DetailSection
      title="받는 곳"
      action={
        isOpen ? (
          <button
            type="button"
            className={`${LINK_CLASS} text-[12px]`}
            onClick={session.close}
          >
            다시 가리기
          </button>
        ) : (
          recipient.privacy.unmaskAllowed && (
            <button
              type="button"
              className={`${LINK_CLASS} text-[12px]`}
              onClick={() => setIsModalOpen(true)}
            >
              가린 정보 보기
            </button>
          )
        )
      }
    >
      <KvList labelWidth={92}>
        <KvRow label="받는 사람">{recipient.name}</KvRow>
        <KvRow label="연락처">
          {isHidden ? "—" : recipient.phone || "—"}
          {isOpen && <CopyButton text={recipient.phone} />}
        </KvRow>
        <KvRow label="주소">
          {isHidden ? "—" : address || "—"}
          {!isOpen && <Note>아래 주소 가림</Note>}
        </KvRow>
        <KvRow label="배송 메모">
          {isOpen
            ? recipient.memo || "없음"
            : recipient.hasMemo
              ? "있음"
              : "없음"}
          {!isOpen && recipient.hasMemo && <Note>주소와 함께 가림</Note>}
        </KvRow>
        <KvRow label="소비자">
          <PanelLink to={consumerPath(consumer.userId)}>소비자 상세</PanelLink>
        </KvRow>
      </KvList>
      {isOpen && (
        <p className="mt-1.5 text-[12px] leading-[18px] text-sz-n-600">
          <b className="font-semibold tabular-nums text-sz-n-900">
            {formatCountdown(session.remainingSeconds)}
          </b>{" "}
          뒤에 다시 가려집니다{reason && ` · ${reason}`}
        </p>
      )}
      {isModalOpen && (
        <UnmaskModal
          lead={
            <>
              <b>{detail.orderNumber}</b>의 연락처 · 주소 · 배송 메모를 엽니다.
            </>
          }
          nickname=""
          isNameMasked={false}
          defaultReason={null}
          isSubmitting={session.isOpening}
          onClose={() => setIsModalOpen(false)}
          onSubmit={async (value) => {
            await session.open(value);
          }}
        />
      )}
    </DetailSection>
  );
}

/** 받는 곳 | 결제 */
export function RecipientAndPayment(props: { detail: AdminOrderDetail }) {
  const { payment, additionalPayments } = props.detail;
  return (
    <TwoColumns>
      <RecipientSection key={props.detail.orderId} detail={props.detail} />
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
            {additionalPayments.map((extra) => (
              <Fragment key={extra.chargeId}>
                <KvRow label="추가 결제">
                  {[
                    formatWon(extra.amount),
                    extra.typeLabel,
                    extra.paidAt && formatEventTime(extra.paidAt),
                    extra.status !== "PAID" && extra.statusLabel,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </KvRow>
                {extra.pgTxId && (
                  <KvRow label="추가 거래번호">
                    {extra.pgTxId}
                    <CopyButton text={extra.pgTxId} />
                  </KvRow>
                )}
              </Fragment>
            ))}
            <KvRow label="취소 가능 잔액">
              {formatWon(payment.amount - payment.cancelledAmount)}
            </KvRow>
            <KvRow label="결제 상태">
              {PAYMENT_STATUS_LABEL[payment.status] ?? payment.status}
              {payment.status === "PAID" &&
                payment.cancelledAmount > 0 &&
                ` · ${formatWon(payment.cancelledAmount)} 취소`}
            </KvRow>
          </KvList>
        ) : (
          <p className="text-[13px] text-sz-n-600">결제 정보가 없습니다</p>
        )}
      </DetailSection>
    </TwoColumns>
  );
}

/** 「답변 완료」 · 「답변 기한 2시간 지남」 · 「답변 대기 · 09.21 12:20까지」 */
function AnswerState(props: {
  isAnswered: boolean;
  dueAt: string | undefined;
}) {
  const { isAnswered, dueAt } = props;
  const holidays = useBusinessHolidays();
  if (isAnswered) return <span>답변 완료</span>;
  if (!dueAt) return <span>답변 대기</span>;
  const due = getAnswerDue({ dueAt }, holidays);
  return due.tone === "over" ? (
    <DueLabel
      due={{ text: `답변 기한 ${due.text}`, tone: due.tone, date: "" }}
    />
  ) : (
    <span>답변 대기 · {due.dateText}</span>
  );
}

/** 이 주문의 문의 — 답변을 기다리는 문의는 기한과 글까지 보인다. 사진은 1:1 문의를 열어야 보인다(열면 기록이 남는다) */
export function OrderInquiries(props: { detail: AdminOrderDetail }) {
  const { inquiries } = props.detail;
  const { data: dues } = useGetInquiryDues(props.detail);
  if (inquiries.length === 0) return null;
  return (
    <DetailSection title={`이 주문의 문의 ${inquiries.length}건`}>
      {inquiries.map((row) => (
        <div key={row.inquiryId} className="mb-3 last:mb-0">
          <p className="mb-1 flex items-baseline gap-3 text-[13px] leading-6 text-sz-n-600">
            <PanelLink to={inquiryPath(row.inquiryId)}>
              {row.inquiryNumber ?? "1:1 문의"}
            </PanelLink>
            <span>{row.typeLabel}</span>
            <AnswerState
              isAnswered={row.answered}
              dueAt={dues?.get(row.inquiryId)}
            />
            <span className="ml-auto text-[12px] tabular-nums">
              {formatEventTime(row.createdAt)}
            </span>
          </p>
          {row.waitingContent && <QuoteBox>{row.waitingContent}</QuoteBox>}
        </div>
      ))}
    </DetailSection>
  );
}
