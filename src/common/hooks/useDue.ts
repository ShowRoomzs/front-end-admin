import { businessHolidayService } from "@/common/services/businessHolidayService";
import {
  describeDue,
  todayInKst,
  type DueInfo,
  type DueUnit,
} from "@/common/utils/dueText";
import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";

/** 한 번에 최대 400일까지 받는다 — 오래 밀린 일까지 세도록 뒤로 넉넉히 잡는다 */
const DAYS_BEFORE = 360;
const DAYS_AFTER = 30;

/** 주말이 아닌 쉬는 날(`yyyy-MM-dd`). 아직 못 받았거나 받지 못하면 `null` */
export function useBusinessHolidays(): ReadonlySet<string> | null {
  const today = todayInKst();
  const from = today.subtract(DAYS_BEFORE, "day").format("YYYY-MM-DD");
  const to = today.add(DAYS_AFTER, "day").format("YYYY-MM-DD");
  const { data } = useQuery({
    queryKey: ["business-holidays", from, to],
    queryFn: () => businessHolidayService.getHolidays(from, to),
    select: toDateSet,
    staleTime: 60 * 60 * 1000,
  });
  return data ?? null;
}

const toDateSet = (list: Array<{ date: string }>): ReadonlySet<string> =>
  new Set(list.map((holiday) => holiday.date));

/** 기한 시각 → 글자와 색. 컴포넌트로 그릴 때는 `DueText`가 더 짧다 */
export function useFormatDue() {
  const holidays = useBusinessHolidays();
  return useCallback(
    (dueAt: string, unit: DueUnit = "day"): DueInfo =>
      describeDue(dueAt, unit, holidays),
    [holidays]
  );
}
