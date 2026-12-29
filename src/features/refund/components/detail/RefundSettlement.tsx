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
import type { RefundSettlement as Settlement } from "@/features/refund/types";

/** 정산 — 이미 정산됐으면 브랜드의 다음 정산에서 얼마를 차감하는지 */
export function RefundSettlement(props: {
  settlement: Settlement;
  group: AdminOrderGroupDetail | undefined;
}) {
  const { settlement, group } = props;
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
          {settlementNumber && (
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
          {settlement.stateLabel}
        </KvRow>
        {deduct && (
          <KvRow label={clawback ? "이 환불" : "환불하면"}>
            브랜드의 다음 정산에서 {formatWon(deduct.brandAmount ?? 0)} 차감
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
