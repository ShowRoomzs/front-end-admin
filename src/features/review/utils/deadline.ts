import {
  addBusinessDays,
  describeDueDate,
  toKstDate,
  type DueInfo,
} from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";

/*
  처리 기한 = 신청일(한국 날짜) + 3영업일 23:59.
  서버가 아직 기한을 주지 않아(AF-3) 화면에서 센다. 서버가 내려 주면 이 파일을 지우고 `DueText`에 그 값을 넘긴다.
*/
const REVIEW_BUSINESS_DAYS = 3;

export function getReviewDeadline(
  submittedAt: string | null,
  holidays: ReadonlySet<string>
): DueInfo | null {
  const submitted = submittedAt ? parseServerDateTime(submittedAt) : null;
  if (!submitted?.isValid()) return null;
  const deadline = addBusinessDays(
    toKstDate(submitted),
    REVIEW_BUSINESS_DAYS,
    holidays
  );
  return describeDueDate(deadline, "day", holidays);
}
