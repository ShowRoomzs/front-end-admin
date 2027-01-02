import { HistorySection } from "@/common/components/Panel/HistorySection";
import {
  useRecalculatedRefund,
  useSettlementParties,
} from "@/features/settlement/hooks/useSettlementParties";
import type { SettlementDetail } from "@/features/settlement/types";
import { historyText } from "@/features/settlement/utils/view";

/** 처리 이력 — 지급에 실패한 뒤 인플루언서가 계좌를 바꾼 때도 함께 보인다 */
export function SettlementHistorySection(props: { detail: SettlementDetail }) {
  const { detail } = props;
  const refund = useRecalculatedRefund(detail);
  const { creatorAccountChangedAt: changedAt, creatorBankName } =
    useSettlementParties(detail);
  // 여러 번 실패했으면 처음 실패한 때
  const failedAt =
    detail.history.filter((row) => row.eventType === "PAYOUT_FAILED").at(-1)
      ?.occurredAt ?? detail.rail.failedPayout?.failedAt;
  // 기한이 지나 확정되면 서버는 같은 때 두 줄을 남긴다 — 확정 한 줄만 보인다
  const expired = detail.history.some(
    (row) => row.eventType === "CONFIRMED_BY_EXPIRY"
  );
  const history = detail.history.filter(
    (row) => !(expired && row.eventType === "ADJUSTMENT_EXPIRED")
  );
  const items = history.map((row) => ({
    label: historyText(row, refund),
    at: row.occurredAt,
    actor: row.actorLabel as string | null,
  }));
  if (changedAt && failedAt && changedAt > failedAt) {
    const index = items.findIndex((item) => item.at < changedAt);
    items.splice(index < 0 ? items.length : index, 0, {
      label: ["인플루언서 정산 계좌 변경", creatorBankName]
        .filter(Boolean)
        .join(" · "),
      at: changedAt,
      actor: null,
    });
  }
  return (
    <HistorySection items={items.map((item, key) => ({ key, ...item }))} />
  );
}
