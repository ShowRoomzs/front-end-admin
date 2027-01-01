import { useBusinessHolidays } from "@/common/hooks/useDue";
import { usePolicyValues } from "@/common/hooks/usePolicyValues";
import { addBusinessDays } from "@/common/utils/dueText";
import { SETTLEMENT_QUERY_KEYS } from "@/features/settlement/constants/params";
import { adminSettlementService } from "@/features/settlement/services/adminSettlementService";
import type { SettlementDetail } from "@/features/settlement/types";
import { todoKey } from "@/features/settlement/utils/board";
import { useQuery } from "@tanstack/react-query";
import type { Dayjs } from "dayjs";

/** 확정 · 승인한 날에서 지급하는 날(「09.23」)을 센다. 공휴일이나 영업일 수를 아직 모르면 `null` */
export function usePayoutDate(): (from: Dayjs) => string | null {
  const holidays = useBusinessHolidays();
  const { data: policy } = usePolicyValues();
  const days = policy?.settlementPayoutBusinessDays;
  return (from) =>
    holidays && typeof days === "number"
      ? addBusinessDays(from, days, holidays).format("MM.DD")
      : null;
}

/** 다시 보내기 · 반환 청구의 기한 — 상세에는 없고 「처리할 일」에만 있다 */
export function useTodoDueAt(detail: SettlementDetail, key: string) {
  const { marketId } = detail.overview;
  const { data } = useQuery({
    queryKey: [SETTLEMENT_QUERY_KEYS.LIST, "TODO_OF", marketId],
    queryFn: () =>
      adminSettlementService.getTodos({ marketId, page: 1, size: 100 }),
  });
  return data?.content.find((todo) => todoKey(todo) === key)?.dueAt ?? null;
}
