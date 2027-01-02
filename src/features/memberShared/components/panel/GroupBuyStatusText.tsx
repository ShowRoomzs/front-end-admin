import type { AdminGroupBuyListItem } from "@/features/groupBuy/types";
import { useStopRequests } from "@/features/memberShared/hooks/useStopRequests";

/** 판매 중인 공구에 중단 · 조기 마감 요청이 와 있으면 그것을 적는다 */
export function GroupBuyStatusText({ row }: { row: AdminGroupBuyListItem }) {
  const isSelling = row.status === "IN_PROGRESS";
  const requests = useStopRequests(isSelling);
  return (
    <>
      {isSelling
        ? (requests.get(row.groupBuyId) ?? "판매 중")
        : row.statusLabel}
    </>
  );
}
