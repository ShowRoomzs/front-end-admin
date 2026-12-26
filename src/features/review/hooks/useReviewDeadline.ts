import { businessHolidayService } from "@/features/review/services/businessHolidayService";
import {
  getReviewDeadline,
  todayInKst,
  type ReviewDeadline,
} from "@/features/review/utils/deadline";
import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";

/** 한 번에 최대 400일까지 받는다 — 오래 밀린 신청까지 세도록 뒤로 넉넉히 잡는다 */
const DAYS_BEFORE = 360;
const DAYS_AFTER = 30;

/**
 * 신청 시각 → 처리 기한 표시. 공휴일을 아직 못 받았거나 받지 못하면 null이다 —
 * 공휴일을 빼먹고 세면 아직 남은 신청을 「지남」으로 보일 수 있어 비워 둔다.
 */
export function useReviewDeadline() {
  const today = todayInKst();
  const from = today.subtract(DAYS_BEFORE, "day").format("YYYY-MM-DD");
  const to = today.add(DAYS_AFTER, "day").format("YYYY-MM-DD");

  const { data: holidays } = useQuery({
    queryKey: ["business-holidays", from, to],
    queryFn: () => businessHolidayService.getHolidays(from, to),
    select: (list) => new Set(list.map((holiday) => holiday.date)),
    staleTime: 60 * 60 * 1000,
  });

  const todayKey = today.format("YYYY-MM-DD");
  return useCallback(
    (submittedAt: string | null): ReviewDeadline | null =>
      holidays
        ? getReviewDeadline(submittedAt, holidays, todayInKst())
        : null,
    // 자정이 지나면 오늘 기준이 바뀐다
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [holidays, todayKey]
  );
}
