import { useBusinessHolidays } from "@/common/hooks/useDue";
import type { DueInfo } from "@/common/utils/dueText";
import { getReviewDeadline } from "@/features/review/utils/deadline";
import { useCallback } from "react";

/**
 * 신청 시각 → 처리 기한 표시. 공휴일을 아직 못 받았거나 받지 못하면 null이다 —
 * 공휴일을 빼먹고 세면 아직 남은 신청을 「지남」으로 보일 수 있어 비워 둔다.
 */
export function useReviewDeadline() {
  const holidays = useBusinessHolidays();
  return useCallback(
    (submittedAt: string | null): DueInfo | null =>
      holidays ? getReviewDeadline(submittedAt, holidays) : null,
    [holidays]
  );
}
