import { DueText } from "@/common/components/Panel/DueText";
import {
  KvList,
  KvRow,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import { NowTitle, PanelLink } from "@/common/components/Panel/StatusBlocks";
import { formatEventTime, toKstDate } from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";
import { INSPECT_NEXT_LABEL } from "@/features/claim/constants/params";
import type { ClaimDetail } from "@/features/claim/types";
import { remainingDays } from "@/features/claim/utils/due";
import { claimNowTitle } from "@/features/claim/utils/view";
import {
  BrandContactRow,
  Note,
} from "@/features/order/components/shared/detailParts";
import type { AdminOrderDetail } from "@/features/order/types";
import { formatWon } from "@/features/order/utils/format";
import dayjs from "dayjs";
import type { ReactNode } from "react";

/** 운영자가 환불 대기에 넣은 건 — 그 밖의 반품 환불은 PG가 바로 보낸다 */
const OPERATOR_REFUND_EVENTS = ["DISPUTE_ACCEPTED", "INSPECTION_UNANSWERED"];

/** 회수 송장을 7일 안에 넣지 않으면 신청이 저절로 취소된다 — 상세는 이 기한을 주지 않는다 */
const COLLECT_DAYS = 7;

/** 지금 — 누구 차례이고 언제까지인지 */
export function ClaimNow(props: {
  detail: ClaimDetail;
  order: AdminOrderDetail | undefined;
}) {
  const { detail, order } = props;
  const { claim, dispute, inspectNotice, legalDeadline } = detail;
  const row = claim.summary;
  const { stage, reshipFee, outcome } = row;
  const isPaused = row.dispute?.deadlinePaused ?? false;
  const pausedAt = row.dispute?.filedAt ?? dispute?.createdAt ?? null;
  const group = order?.groups.find(
    (item) => item.deliveryGroupId === detail.deliveryGroupId
  );

  /** 멈췄으면 「멈춤 · 남은 N일」, 아니면 기한 */
  const dueRow = (dueAt: string, note?: string): ReactNode =>
    isPaused ? (
      `멈춤${pausedAt ? ` · 남은 ${remainingDays(dueAt, pausedAt)}일` : ""}`
    ) : (
      <>
        <DueText dueAt={dueAt} isFull />
        {note && <Note>{note}</Note>}
      </>
    );
  const isReturn = row.type === "RETURN";
  const isRefund =
    outcome?.code === "REFUND_PENDING" || outcome?.code === "REFUNDED";
  const isByOperator = claim.history.some((item) =>
    OPERATOR_REFUND_EVENTS.includes(item.eventType)
  );
  const refundAmount = row.amount ?? claim.refund?.requestExpectedAmount;
  const isBrandTurn =
    outcome === null &&
    (stage === "INSPECTION" || stage === "RESHIP" || stage === "REJECT_HOLD");

  return (
    <PanelSection title="지금">
      <NowTitle>{claimNowTitle(detail)}</NowTitle>
      <KvList labelWidth={116}>
        {outcome === null && dispute && !dispute.answered && (
          <KvRow label="답변 기한">
            <DueText dueAt={dispute.dueAt} unit="business" isFull />
          </KvRow>
        )}
        {outcome === null &&
          stage === "REJECT_HOLD" &&
          reshipFee?.status === "PENDING" && (
            <KvRow label="재발송비 결제">
              {reshipFee.dueAt
                ? dueRow(reshipFee.dueAt)
                : isPaused
                  ? "멈춤"
                  : formatWon(reshipFee.amount)}
            </KvRow>
          )}
        {outcome === null && stage === "COLLECT_WAIT" && (
          <KvRow label="입력 기한">
            {toKstDate(parseServerDateTime(row.requestedAt))
              .add(COLLECT_DAYS, "day")
              .format("MM.DD")}
            까지
            <Note>지나면 신청이 자동으로 취소됨</Note>
          </KvRow>
        )}
        {outcome === null && stage === "INSPECTION" && (
          <>
            {row.inspectDueAt && (
              <KvRow label="검수 기한">
                <DueText dueAt={row.inspectDueAt} unit="business" isFull />
              </KvRow>
            )}
            {(inspectNotice.count > 0 || (row.overdue && !isReturn)) && (
              <KvRow label="자동 알림">
                {inspectNotice.count}회 · 답 없음
                {inspectNotice.lastAt && (
                  <Note>마지막 {formatEventTime(inspectNotice.lastAt)}</Note>
                )}
              </KvRow>
            )}
            {!detail.canRefundUnanswered && (
              <KvRow
                label={
                  row.overdue && !isReturn ? "답이 없으면" : "기한이 지나면"
                }
              >
                {INSPECT_NEXT_LABEL[row.type]}
                {isReturn &&
                  claim.refund &&
                  ` · ${formatWon(claim.refund.requestExpectedAmount)} 환불`}
              </KvRow>
            )}
          </>
        )}
        {outcome === null &&
          isReturn &&
          (stage === "COLLECT_WAIT" || stage === "COLLECTING") &&
          claim.refund && (
            <KvRow label="통과하면">
              {formatWon(claim.refund.requestExpectedAmount)} 환불
            </KvRow>
          )}
        {outcome === null && stage === "RESHIP" && (
          <KvRow label="보낼 상품">{row.shipLabel ?? row.productLabel}</KvRow>
        )}
        {outcome === null && row.storage && stage === "REJECT_HOLD" && (
          <>
            <KvRow label="보관 안내">
              {row.storage.noticeCount}회
              {row.storage.lastNoticeAt && (
                <Note>마지막 {formatEventTime(row.storage.lastNoticeAt)}</Note>
              )}
            </KvRow>
            {row.storage.storageDueAt && (
              <KvRow label="보관 기한">
                {dueRow(row.storage.storageDueAt)}
              </KvRow>
            )}
          </>
        )}
        {legalDeadline && outcome === null && (
          <KvRow label="반품 가능 기한">
            {dayjs(legalDeadline.appliedDeadline).format("YYYY.MM.DD")}
            <span className="block text-[12px] text-sz-n-600">
              {legalDeadline.noticeDeadline === legalDeadline.appliedDeadline
                ? `하자를 안 날 ${dayjs(legalDeadline.noticedOn).format("MM.DD")}부터 30일`
                : `받은 날 ${dayjs(legalDeadline.suppliedOn).format("MM.DD")}부터 3개월`}
            </span>
          </KvRow>
        )}
        {isRefund && (
          <>
            {refundAmount !== undefined && (
              <KvRow label="환불">{formatWon(refundAmount)}</KvRow>
            )}
            {detail.refundExecutedAt && (
              <KvRow label="환불한 때">
                {formatEventTime(detail.refundExecutedAt)}
              </KvRow>
            )}
            <KvRow label="보내는 방법">
              {isByOperator
                ? "환불 관리에서 운영자가 보냄"
                : "PG가 자동으로 보냄"}
              <span className="block">
                <PanelLink
                  to={`/order/refund?keyword=${encodeURIComponent(claim.orderNumber)}`}
                >
                  환불 관리
                </PanelLink>
              </span>
            </KvRow>
          </>
        )}
        {outcome && !isRefund && row.completedAt && (
          <KvRow label="끝난 때">{formatEventTime(row.completedAt)}</KvRow>
        )}
        {claim.result?.confirmDueAt && !claim.purchaseConfirm && (
          <KvRow label="자동 구매확정">
            <DueText dueAt={claim.result.confirmDueAt} isFull />
          </KvRow>
        )}
        {isBrandTurn && <BrandContactRow marketId={group?.marketId ?? null} />}
      </KvList>
    </PanelSection>
  );
}
