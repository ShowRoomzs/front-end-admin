import {
  KvList,
  KvRow,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import { Note } from "@/features/order/components/shared/detailParts";
import { settlementPath } from "@/features/order/constants/params";
import type { AdminOrderGroupDetail } from "@/features/order/types";
import { formatMonthDay, formatWon } from "@/features/order/utils/format";
import type { RefundDetail } from "@/features/refund/types";

/** 아직 정산 전이면 이 환불 때문에 정산이 어떻게 되는지 */
function settlementText(
  detail: RefundDetail,
  group: AdminOrderGroupDetail | undefined,
  settledAt: string | null
) {
  const { settlement, method, status, target, source, reason } = detail;
  if (method === "BANK_TRANSFER") return "영향 없음";
  if (settledAt) return `${formatMonthDay(settledAt)} 지급 완료`;
  if (settlement.state !== "BEFORE_SETTLEMENT") return settlement.stateLabel;
  if (status === "VOID") return "그대로 들어감";
  if (target?.partial) {
    const left = group?.items
      .filter((item) => item.status !== "CANCELLED")
      .reduce((sum, item) => sum + item.quantity - item.returnedQuantity, 0);
    // 아직 나가지 않은 환불은 돌려받은 수량에 들어 있지 않다
    return status === "DONE" && left
      ? `남은 ${left}개만 들어감`
      : "남은 상품만 들어감";
  }
  // 검수에 답이 없던 교환은 환불하기 전까지 정산이 정해지지 않는다
  if (reason?.code === "INSPECTION_UNANSWERED" && status !== "DONE") {
    return "아직 들어가지 않음";
  }
  return source.claimId !== null || group?.status === "CANCELLED"
    ? "들어가지 않음"
    : "이번 정산에서 빠짐";
}

/** 정산 — 이미 정산됐으면 브랜드의 다음 정산에서 얼마를 차감하는지 */
export function RefundSettlement(props: {
  detail: RefundDetail;
  group: AdminOrderGroupDetail | undefined;
  /** 정산을 지급한 때 — 지급 전이면 null */
  settledAt: string | null;
}) {
  const { detail, group, settledAt } = props;
  const { settlement } = detail;
  const { clawback, expectedClawback, settlementNumber } = settlement;
  const deduct = clawback ?? expectedClawback;
  const settlementId = group?.settlement?.settlementId;
  const confirm = group?.purchaseConfirm;
  return (
    <PanelSection title="정산">
      <KvList labelWidth={116}>
        {confirm && group.status !== "CANCELLED" && (
          <KvRow label="구매확정">
            {confirm.confirmedAt
              ? formatMonthDay(confirm.confirmedAt)
              : confirm.paused
                ? `멈춤 · 남은 ${confirm.remainingDays ?? 0}일`
                : confirm.dueAt
                  ? `${formatMonthDay(confirm.dueAt)} 예정`
                  : "아직 정해지지 않음"}
          </KvRow>
        )}
        <KvRow label="정산">
          {settlementNumber && !settledAt && (
            <>
              {settlementId !== undefined ? (
                <PanelLink to={settlementPath(settlementId)}>
                  {settlementNumber}
                </PanelLink>
              ) : (
                settlementNumber
              )}{" "}
              ·{" "}
            </>
          )}
          {settlementText(detail, group, settledAt)}
        </KvRow>
        {deduct && (
          <KvRow label="이 환불">
            브랜드의 다음 정산에서{" "}
            {clawback && `${formatWon(deduct.brandAmount ?? 0)} `}차감
            {clawback && (
              <Note>
                {clawback.clawbackNumber} · {clawback.statusLabel}
              </Note>
            )}
            {/* 예전에 만든 인플루언서 차감 행이 있을 때만 */}
            {(deduct.creatorAmount ?? 0) > 0 && (
              <span className="block">
                인플루언서 {formatWon(deduct.creatorAmount ?? 0)} 차감
              </span>
            )}
          </KvRow>
        )}
      </KvList>
    </PanelSection>
  );
}
