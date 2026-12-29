import { apiInstance } from "@/common/lib/apiInstance";
import { SERVER_TABS } from "@/features/metrics/constants/metrics";
import type { AdminMetrics, MetricsTab } from "@/features/metrics/types";

/** 서버에 묻는 기간 — 이번 달은 서버 프리셋(M1), 나머지는 날짜로 */
export type MetricsRange =
  { preset: "M1" } | { preset: "CUSTOM"; from: string; to: string };

export type MetricsByTab = Record<MetricsTab, AdminMetrics>;

/*
  지표 계산은 서버 커넥션을 오래 잡는다(한 번에 두 개까지만 계산하고, 겹치면 다른 API가 멈춘 적이 있다).
  그래서 화면이 무엇을 부르든 한 번에 하나씩만 나가게 줄을 세운다. 이미 나간 요청은 서버가 끝까지 계산하므로
  끊지 않고 기다리고, 아직 못 나간 요청은 필요 없어지면(기간을 또 바꿈) 보내지 않는다.
*/
let lastRequest: Promise<unknown> = Promise.resolve();

function enqueue<T>(signal: AbortSignal, request: () => Promise<T>) {
  const run = lastRequest.then(() => {
    signal.throwIfAborted();
    return request();
  });
  lastRequest = run.catch(() => undefined);
  return run;
}

async function getMetrics(range: MetricsRange, tab: MetricsTab) {
  const { data } = await apiInstance.get<AdminMetrics>("/admin/metrics", {
    params: { ...range, tab },
    // 실패는 본문 자리가 그린다(METRICS_BUSY면 서버 문구 + [다시 시도])
    suppressErrorToast: true,
  });
  return data;
}

export const adminMetricsService = {
  /** 한 기간의 숫자 전부 — 다섯 번을 차례로 부른다(같은 기간은 서버가 한 번만 계산한다) */
  getRange: async (range: MetricsRange, signal: AbortSignal) => {
    const result: Partial<MetricsByTab> = {};
    for (const tab of SERVER_TABS) {
      result[tab] = await enqueue(signal, () => getMetrics(range, tab));
    }
    return result as MetricsByTab;
  },

  /** 막대 하나(그날 · 그 주 · 그달)의 표 */
  getBreakdown: async (
    range: MetricsRange,
    tab: MetricsTab,
    signal: AbortSignal
  ) => {
    const data = await enqueue(signal, () => getMetrics(range, tab));
    return data.breakdown;
  },
};
