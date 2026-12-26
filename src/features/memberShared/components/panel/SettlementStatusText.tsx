import { TEXT_OVER } from "@/common/components/Panel/panelStyle";
import { wallMonthDay } from "@/features/memberShared/utils/format";
import type { SettlementListItem } from "@/features/settlement/types";

/** 「08.19 지급 예정」 — 나머지 상태는 정산 관리와 같은 이름 */
export function SettlementStatusText({ row }: { row: SettlementListItem }) {
  if (row.status === "PAYOUT_FAILED") {
    return <span className={TEXT_OVER}>{row.statusLabel}</span>;
  }
  if (row.scheduleKind === "PAYOUT_DUE" && row.scheduleAt) {
    return <>{wallMonthDay(row.scheduleAt)} 지급 예정</>;
  }
  return <>{row.statusLabel}</>;
}
