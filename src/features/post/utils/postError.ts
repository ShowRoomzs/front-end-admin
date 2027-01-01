import toast from "@/common/lib/toast";
import { getApiError } from "@/common/utils/apiError";

/** 다른 운영자가 먼저 처리해 상태가 바뀐 경우 */
const ALREADY_HANDLED = new Set([
  "POST_NOT_EDITABLE",
  "POST_REPORT_NOTHING_TO_CLOSE",
  "POST_SUSPENSION_NOT_CANCELABLE",
  "POST_APPEAL_ALREADY_REVIEWED",
  "GROUP_BUY_POST_ALREADY_HIDDEN",
]);

/** 실패를 알린다. 이미 처리된 게시물이면 true — 창을 닫고 다음으로 간다 */
export function notifyPostError(error: unknown, title: string): boolean {
  const { code, message } = getApiError(error);
  if (code && ALREADY_HANDLED.has(code)) {
    toast.info("다른 운영자가 먼저 처리했습니다.");
    return true;
  }
  toast.error(title, message ? { description: message } : undefined);
  return false;
}
