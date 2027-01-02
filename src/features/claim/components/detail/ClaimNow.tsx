import { CopyButton } from "@/common/components/Panel/CopyButton";
import { DueText } from "@/common/components/Panel/DueText";
import {
  KvList,
  KvRow,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import { NowTitle, PanelLink } from "@/common/components/Panel/StatusBlocks";
import { formatEventTime, toKstDate } from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";
import { useGetBrandMemberDetail } from "@/features/brandMember/hooks/useBrandMember";
import {
  CLAIM_OUTCOME_LABEL,
  claimDetailPath,
  INSPECT_NEXT_LABEL,
} from "@/features/claim/constants/params";
import { useGetClaimRow } from "@/features/claim/hooks/useAdminClaimQueries";
import type { ClaimDetail } from "@/features/claim/types";
import { remainingDays } from "@/features/claim/utils/due";
import {
  claimNowTitle,
  isAcceptedRefund,
  isFreightDispute,
  splitPartner,
  type ClaimTaskKind,
} from "@/features/claim/utils/view";
import {
  BrandContactRow,
  Note,
} from "@/features/order/components/shared/detailParts";
import type { AdminOrderDetail } from "@/features/order/types";
import { formatMonthDay, formatWon } from "@/features/order/utils/format";
import dayjs from "dayjs";
import type { ReactNode } from "react";

/** 운영자가 환불 대기에 넣은 건 — 그 밖의 반품 환불은 PG가 바로 보낸다 */
const OPERATOR_REFUND_EVENTS = ["DISPUTE_ACCEPTED", "INSPECTION_UNANSWERED"];

/** 회수 송장을 7일 안에 넣지 않으면 신청이 저절로 취소된다 — 상세는 이 기한을 주지 않는다 */
const COLLECT_DAYS = 7;

/** 탈퇴한 브랜드 — 언제 탈퇴했는지와 마지막 담당자 연락처 */
function WithdrawnBrandRows(props: {
  brandName: string;
  marketId: number | null;
}) {
  const { data } = useGetBrandMemberDetail(props.marketId);
  const approvedAt = data?.rail.currentStatus.withdrawal?.approvedAt;
  const { managerName = null, managerContact = null } = data?.basicInfo ?? {};
  return (
    <>
      <KvRow label="브랜드">
        {props.brandName}
        {approvedAt ? ` · ${formatMonthDay(approvedAt)} 탈퇴` : " · 탈퇴"}
      </KvRow>
      {data && (
        <KvRow label="마지막 연락처">
          {[managerName, managerContact].filter(Boolean).join(" ") || "—"}
          {managerContact && <CopyButton text={managerContact} />}
        </KvRow>
      )}
    </>
  );
}

/** 지금 — 누구 차례이고 언제까지인지 */
export function ClaimNow(props: {
  detail: ClaimDetail;
  order: AdminOrderDetail | undefined;
  kind: ClaimTaskKind | null;
}) {
  const { detail, order, kind } = props;
  const { claim, dispute, inspectNotice, legalDeadline } = detail;
  const row = claim.summary;
  const { stage, reshipFee, outcome } = row;
  const isPaused = row.dispute?.deadlinePaused ?? false;
  const pausedAt = row.dispute?.filedAt ?? dispute?.createdAt ?? null;
  const group = order?.groups.find(
    (item) => item.deliveryGroupId === detail.deliveryGroupId
  );

  const isReshipWait =
    outcome === null && stage === "RESHIP" && !row.reshipTrackingNumber;
  const { data: waitingRow } = useGetClaimRow(
    isReshipWait && !isPaused ? row.claimNumber : null
  );
  const partner = claim.rejection ? undefined : splitPartner(detail);
  const { data: partnerRow } = useGetClaimRow(partner?.claimNumber ?? null);
  const partnerOutcome = partnerRow?.claim.outcome;
  const isAccepted = isAcceptedRefund(detail);
  /** 이의를 받아들여 환불 대기에 넣은 환불 */
  const refundTask = isAccepted
    ? group?.refunds.find((item) => item.source === "OPERATOR_REASON")
    : undefined;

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
  const refundText = [
    refundAmount !== undefined && formatWon(refundAmount),
    detail.refundExecutedAt && formatEventTime(detail.refundExecutedAt),
  ]
    .filter(Boolean)
    .join(" · ");
  const isBrandTurn =
    kind === "DISPUTE" ||
    (outcome === null &&
      (stage === "INSPECTION" ||
        stage === "RESHIP" ||
        stage === "REJECT_HOLD"));
  const marketId = group?.marketId ?? null;

  return (
    <PanelSection title="지금">
      <NowTitle>{claimNowTitle(detail, kind)}</NowTitle>
      <KvList labelWidth={116}>
        {kind === "DISPUTE" && dispute && (
          <KvRow label="답변 기한">
            <DueText dueAt={dispute.dueAt} unit="business" isFull />
          </KvRow>
        )}
        {kind === "DISPUTE" && isFreightDispute(detail) && isRefund && (
          <KvRow label="이미 환불">{refundText}</KvRow>
        )}
        {kind === "DISPUTE" && stage === "RESHIP" && (
          <KvRow
            label={
              row.reshipReason === "REJECT_RETURN"
                ? "원래 상품 재발송"
                : "새 상품 재발송"
            }
          >
            {row.reshipTrackingNumber ? "송장 등록됨" : "송장 등록 전"}
            {isPaused && " · 멈춤"}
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
          <>
            <KvRow label="입력 기한">
              {toKstDate(parseServerDateTime(row.requestedAt))
                .add(COLLECT_DAYS, "day")
                .format("MM.DD")}
              까지
            </KvRow>
            <KvRow label="기한이 지나면">신청 자동 취소</KvRow>
          </>
        )}
        {outcome === null && stage === "INSPECTION" && (
          <>
            {row.inspectDueAt && (
              <KvRow label="검수 기한">
                <DueText
                  dueAt={row.inspectDueAt}
                  unit="business"
                  isFull
                  // 탈퇴한 브랜드라 운영자가 검수할 때는 남은 기한에 색을 넣지 않는다(시안 B5)
                  isPlain={kind === "INSPECTION"}
                />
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
        {waitingRow?.stageDueAt && (
          <KvRow label="재발송 기한">
            <DueText dueAt={waitingRow.stageDueAt} unit="business" isFull />
          </KvRow>
        )}
        {outcome === null && stage === "RESHIP" && kind === null && (
          <KvRow label="보낼 상품">{row.shipLabel ?? row.productLabel}</KvRow>
        )}
        {outcome === null && row.storage && stage === "REJECT_HOLD" && (
          <>
            {row.storage.noticeCount > 0 && (
              <KvRow label="보관 안내">
                {row.storage.noticeCount}회
                {row.storage.lastNoticeAt && (
                  <Note>
                    마지막 {formatEventTime(row.storage.lastNoticeAt)}
                  </Note>
                )}
              </KvRow>
            )}
            {row.storage.storageDueAt && (
              <KvRow label="보관 기한">
                {dueRow(row.storage.storageDueAt)}
              </KvRow>
            )}
          </>
        )}
        {legalDeadline && outcome === null && stage === "COLLECT_WAIT" && (
          <KvRow label="반품 가능 기한">
            {dayjs(legalDeadline.appliedDeadline).format("MM.DD")}
            <Note>
              {legalDeadline.noticeDeadline === legalDeadline.appliedDeadline
                ? `하자를 안 날 ${dayjs(legalDeadline.noticedOn).format("MM.DD")} + 30일`
                : `받은 날 ${dayjs(legalDeadline.suppliedOn).format("MM.DD")} + 3개월`}
            </Note>
          </KvRow>
        )}
        {isAccepted && kind !== "DISPUTE" && (
          <>
            <KvRow label="환불 관리">
              <PanelLink
                to={`/order/refund?keyword=${encodeURIComponent(refundTask?.refundNo ?? claim.orderNumber)}`}
              >
                {refundTask?.refundNo ?? "환불 보기"}
              </PanelLink>
            </KvRow>
            <KvRow label="환불 금액">{refundText}</KvRow>
            {(reshipFee?.status === "VOID" ||
              reshipFee?.status === "REFUNDED") && (
              <KvRow label="재발송비">
                {formatWon(reshipFee.amount)}{" "}
                {reshipFee.status === "VOID" ? "청구 취소" : "돌려줌"}
              </KvRow>
            )}
          </>
        )}
        {isRefund && !isAccepted && kind !== "DISPUTE" && (
          <>
            <KvRow label="환불">{refundText}</KvRow>
            <KvRow label="환불 방법">
              {isByOperator ? (
                <PanelLink
                  to={`/order/refund?keyword=${encodeURIComponent(claim.orderNumber)}`}
                >
                  환불 관리
                </PanelLink>
              ) : (
                "결제 취소 · PG 자동"
              )}
            </KvRow>
          </>
        )}
        {outcome && !isRefund && row.completedAt && (
          <KvRow label="끝난 때">{formatEventTime(row.completedAt)}</KvRow>
        )}
        {partner && (
          <KvRow label="반려한 상품">
            <PanelLink to={claimDetailPath(partner.claimId)}>
              {partner.claimNumber}
            </PanelLink>{" "}
            ·{" "}
            {partnerOutcome
              ? (CLAIM_OUTCOME_LABEL[partnerOutcome.code] ??
                partnerOutcome.label)
              : partner.statusLabel}
          </KvRow>
        )}
        {claim.result?.confirmDueAt && !claim.purchaseConfirm && (
          <KvRow label="자동 구매확정">
            <DueText dueAt={claim.result.confirmDueAt} isFull />
          </KvRow>
        )}
        {kind === "INSPECTION" ? (
          <WithdrawnBrandRows
            brandName={detail.brandName}
            marketId={marketId}
          />
        ) : (
          isBrandTurn && <BrandContactRow marketId={marketId} />
        )}
      </KvList>
    </PanelSection>
  );
}
