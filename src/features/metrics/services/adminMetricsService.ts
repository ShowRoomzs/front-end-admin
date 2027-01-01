import { apiInstance } from "@/common/lib/apiInstance";
import type {
  AdminMetrics,
  MetricKey,
  MetricsChart,
  MetricsPeriodParams,
  MetricsTable,
  MetricsTableBy,
  MetricsUnit,
} from "@/features/metrics/types";

export type ChartParams = MetricsPeriodParams & { unit?: MetricsUnit };

export type TableParams = ChartParams & {
  by?: MetricsTableBy;
  /** 막대의 첫날 */
  bucket?: string;
};

/*
  지표 계산은 서버 커넥션을 오래 잡는다(한 번에 두 개까지만 계산하고, 겹치면 다른 API가 멈춘 적이 있다).
  그래서 화면이 무엇을 부르든 한 번에 하나씩만 나가게 줄을 세운다. 이미 나간 요청은 서버가 끝까지 계산하므로
  끊지 않고 기다리고, 아직 못 나간 요청은 필요 없어지면(기간을 또 바꿈) 보내지 않는다.
*/
let lastRequest: Promise<unknown> = Promise.resolve();

function get<T>(path: string, params: object, signal: AbortSignal) {
  const run = lastRequest.then(async () => {
    signal.throwIfAborted();
    const { data } = await apiInstance.get<T>(`/admin/metrics${path}`, {
      params,
      // 실패는 본문 자리가 그린다(METRICS_BUSY면 서버 문구 + [다시 시도])
      suppressErrorToast: true,
    });
    return data;
  });
  lastRequest = run.catch(() => undefined);
  return run;
}

export const adminMetricsService = {
  getSummary: (params: MetricsPeriodParams, signal: AbortSignal) =>
    get<AdminMetrics>("", params, signal),

  getChart: (key: MetricKey, params: ChartParams, signal: AbortSignal) =>
    get<MetricsChart>(`/${key}/chart`, params, signal),

  getTable: (key: MetricKey, params: TableParams, signal: AbortSignal) =>
    get<MetricsTable>(`/${key}/table`, params, signal),
};
