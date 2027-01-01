import { isAxiosError } from "axios";

/** 서버가 바쁘면(METRICS_BUSY) 서버 문구를 그대로 보인다 */
export function getMetricsError(error: unknown) {
  const message = isAxiosError<{ message?: string }>(error)
    ? error.response?.data?.message
    : null;
  return message || "운영 지표를 불러오지 못했습니다";
}
