import axios from "axios";

/** 서버 업무 오류(`ErrorResponse { code, message }`) — `suppressErrorToast`로 알림을 끈 요청에서 읽는다 */
export function getApiError(error: unknown): {
  status: number | undefined;
  code: string | undefined;
  message: string | undefined;
} {
  if (!axios.isAxiosError<{ code?: string; message?: string }>(error)) {
    return { status: undefined, code: undefined, message: undefined };
  }
  const { status, data } = error.response ?? {};
  return { status, code: data?.code, message: data?.message };
}
