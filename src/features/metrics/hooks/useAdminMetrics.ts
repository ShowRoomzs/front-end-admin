import {
  METRICS_QUERY_KEYS,
  METRICS_STALE_TIME,
} from "@/features/metrics/constants/queryKeys";
import { adminMetricsService } from "@/features/metrics/services/adminMetricsService";
import type {
  ChartParams,
  TableParams,
} from "@/features/metrics/services/adminMetricsService";
import type { MetricKey, MetricsPeriodParams } from "@/features/metrics/types";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

/** 화살표를 빠르게 눌러 지나가는 기간 · 숫자까지 서버에 계산시키지 않는다 */
const PERIOD_SETTLE_MS = 350;
const DETAIL_SETTLE_MS = 150;

function settle(signal: AbortSignal, delay: number) {
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(resolve, delay);
    signal.addEventListener("abort", () => {
      window.clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

const COMMON_OPTIONS = {
  staleTime: METRICS_STALE_TIME,
  gcTime: METRICS_STALE_TIME,
  // 서버가 바쁘면 503 METRICS_BUSY — 자동 재시도는 바쁜 서버에 계산을 더 쌓는다.
  // 다시 부르는 것은 화면의 [다시 시도]로만 한다
  retry: false,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
} as const;

export function useMetricsSummary(params: MetricsPeriodParams) {
  return useQuery({
    queryKey: [METRICS_QUERY_KEYS.SUMMARY, params],
    queryFn: async ({ signal }) => {
      await settle(signal, PERIOD_SETTLE_MS);
      return adminMetricsService.getSummary(params, signal);
    },
    ...COMMON_OPTIONS,
  });
}

/** 막대 단위를 바꾸는 동안은 앞의 그래프를 둔다 — 숫자 · 기간이 바뀌면 부르는 쪽이 새로 그린다 */
export function useMetricsChart(key: MetricKey, params: ChartParams) {
  return useQuery({
    queryKey: [METRICS_QUERY_KEYS.CHART, key, params],
    queryFn: async ({ signal }) => {
      await settle(signal, DETAIL_SETTLE_MS);
      return adminMetricsService.getChart(key, params, signal);
    },
    placeholderData: keepPreviousData,
    ...COMMON_OPTIONS,
  });
}

export function useMetricsTable(key: MetricKey, params: TableParams) {
  return useQuery({
    queryKey: [METRICS_QUERY_KEYS.TABLE, key, params],
    queryFn: async ({ signal }) => {
      await settle(signal, DETAIL_SETTLE_MS);
      return adminMetricsService.getTable(key, params, signal);
    },
    placeholderData: keepPreviousData,
    ...COMMON_OPTIONS,
  });
}
