import { useGroupBuyTasks } from "@/features/groupBuy/hooks/useGroupBuyTasks";
import type { AdminGroupBuyTodoItem } from "@/features/groupBuy/types";

const REQUEST_LABEL: Partial<Record<AdminGroupBuyTodoItem["kind"], string>> = {
  SUSPEND_REQUEST: "중단 요청",
  EARLY_CLOSE_REQUEST: "조기 마감 요청",
};

/** 공구 번호 → 「중단 요청」 · 「조기 마감 요청」 — 공구 목록에는 없어 공구 할 일에서 읽는다 */
export function useStopRequests(isEnabled = true) {
  const { rows } = useGroupBuyTasks("", isEnabled);
  const requests = new Map<number, string>();
  rows.forEach((todo) => {
    const label = REQUEST_LABEL[todo.kind];
    if (label) requests.set(todo.groupBuyId, label);
  });
  return requests;
}
