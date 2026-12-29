import { parseServerDateTime } from "@/common/utils/formatDate";
import { DEV_MOCK_ENABLED } from "@/common/utils/devMock";
import type { Detail } from "@/features/groupBuy/utils/view";
import dayjs from "dayjs";

export interface DailyOrders {
  /** 「08.04」 */
  date: string;
  count: number;
}

/**
 * 날짜별 주문 — 서버에 아직 없다(AG-28). 개발 서버에서만 주문 합계를 날짜로 나눠 모양을 보이고,
 * 배포본에서는 null을 돌려 화면이 「준비 중」을 적는다.
 */
export function getDailyOrders(
  detail: Detail,
  total: number | null
): Array<DailyOrders> | null {
  if (!DEV_MOCK_ENABLED || !total) return null;
  const { startAt, endAt } = detail.timeline;
  const start = parseServerDateTime(startAt).startOf("day");
  const last = parseServerDateTime(detail.groupBuy.endedAt ?? endAt);
  const end = last.isBefore(dayjs()) ? last : dayjs();
  const days = Math.max(1, end.startOf("day").diff(start, "day") + 1);
  const weights = Array.from({ length: days }, (_, day) => 1 / (day + 2));
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map((weight, day) => ({
    date: start.add(day, "day").format("MM.DD"),
    count: Math.round((total * weight) / sum),
  }));
}
