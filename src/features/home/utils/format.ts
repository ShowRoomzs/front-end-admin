import { parseServerDateTime } from "@/common/utils/formatDate";
import { INTEGRATION_LABEL } from "@/features/home/constants/labels";
import type { AdminHomeIntegration } from "@/features/home/types";
import type { Dayjs } from "dayjs";

const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];

export function weekdayOf(date: Dayjs) {
  return `${WEEKDAY[date.day()]}요일`;
}

/** 「9월 18일 금요일」 */
export function dayTitle(date: Dayjs) {
  return `${date.format("M월 D일")} ${weekdayOf(date)}`;
}

/**
 * 「09:30」 — 서버 시각(UTC 순간 `…Z` → 로컬). now() 기반 시각과 일정 시각(공구 시작 · 종료 ·
 * 확인 마감 · 조정 기한 — 한국 시각으로 계산해 UTC로 바꾼 값) 모두 이 함수로 읽는다.
 */
export function serverClock(value: string) {
  return parseServerDateTime(value).format("HH:mm");
}

export function integrationLabel(integration: AdminHomeIntegration) {
  return (
    INTEGRATION_LABEL[integration.key as keyof typeof INTEGRATION_LABEL] ??
    integration.label
  );
}

/** 장애 · 지연 상태 — 배너 대상 */
export function isIntegrationDown(integration: AdminHomeIntegration) {
  return integration.status === "DEGRADED" || integration.status === "DOWN";
}

export function formatNumber(value: number) {
  return value.toLocaleString("ko-KR");
}

/** 그래프 눈금 3칸 — 최댓값을 덮는 가장 작은 1 · 2 · 5 × 10ⁿ 간격 */
export function chartStep(max: number) {
  const need = Math.max(max, 1) / 3;
  const unit = 10 ** Math.floor(Math.log10(need));
  const step = [1, 2, 5, 10].find((n) => n * unit >= need) ?? 10;
  return Math.max(1, step * unit);
}

/** 눈금 글자 — 「200만」 「1.5억」 「5,000」 */
export function axisText(value: number) {
  if (value >= 100_000_000) return `${formatNumber(value / 100_000_000)}억`;
  if (value >= 10_000) return `${formatNumber(value / 10_000)}만`;
  return formatNumber(value);
}
