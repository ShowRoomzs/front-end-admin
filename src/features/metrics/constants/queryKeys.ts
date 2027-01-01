export const METRICS_QUERY_KEYS = {
  SUMMARY: "admin-metrics-summary",
  CHART: "admin-metrics-chart",
  TABLE: "admin-metrics-table",
} as const;

/** 서버가 같은 기간 계산을 10분 캐시하고, 기준이 어제까지라 값이 바뀌지 않는다 */
export const METRICS_STALE_TIME = 10 * 60_000;
