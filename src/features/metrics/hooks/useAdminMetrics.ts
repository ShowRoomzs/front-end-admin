import {
  METRICS_QUERY_KEYS,
  METRICS_STALE_TIME,
} from "@/features/metrics/constants/queryKeys";
import { adminMetricsService } from "@/features/metrics/services/adminMetricsService";
import type { MetricsRange } from "@/features/metrics/services/adminMetricsService";
import type { MetricsTab } from "@/features/metrics/types";
import { useQuery } from "@tanstack/react-query";

/** 화살표를 빠르게 눌러 지나가는 기간까지 서버에 계산시키지 않는다 */
const SETTLE_MS = 350;

function settle(signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(resolve, SETTLE_MS);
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

export function useMetricsRange(range: MetricsRange | null) {
  return useQuery({
    queryKey: [METRICS_QUERY_KEYS.RANGE, range],
    queryFn: async ({ signal }) => {
      await settle(signal);
      return adminMetricsService.getRange(range!, signal);
    },
    enabled: range !== null,
    ...COMMON_OPTIONS,
  });
}

export function useMetricsBreakdown(
  range: MetricsRange | null,
  tab: MetricsTab | null
) {
  return useQuery({
    queryKey: [METRICS_QUERY_KEYS.BREAKDOWN, range, tab],
    queryFn: async ({ signal }) => {
      await settle(signal);
      return adminMetricsService.getBreakdown(range!, tab!, signal);
    },
    enabled: range !== null && tab !== null,
    ...COMMON_OPTIONS,
  });
}
