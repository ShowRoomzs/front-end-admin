import { ORDER_QUERY_KEYS } from "@/features/order/constants/queryKeys";
import { orderService } from "@/features/order/services/orderService";
import type { OrderTodo, OrderTodoQuery } from "@/features/order/types";
import { useQuery } from "@tanstack/react-query";

const POLL_MS = 60_000;

/** 전부 — 같은 공구의 늦은 주문을 한 줄로 묶어야 해서 나눠 받지 않는다 */
async function fetchTodos(filter: OrderTodoQuery) {
  const items: Array<OrderTodo> = [];
  for (let page = 1; ; page += 1) {
    const data = await orderService.getTodos({ ...filter, page, size: 100 });
    items.push(...data.content);
    if (!data.pageInfo.hasNext) return items;
  }
}

/** 주문 관리의 처리할 일 — 기한 가까운 순(서버 고정) */
export function useOrderTasks(filter: OrderTodoQuery = {}) {
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.TASKS, filter],
    queryFn: () => fetchTodos(filter),
    refetchInterval: POLL_MS,
    staleTime: 10_000,
  });
}

/** 왼쪽 메뉴 숫자 — 처리할 일과 같은 계산이고, 줄은 받지 않는다 */
export function useOrderTaskCount() {
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.TASKS, "count"],
    queryFn: () => orderService.getTodos({ page: 1, size: 1 }),
    select: ({ content, pageInfo }) => ({
      count: pageInfo.totalResults,
      firstDueAt: content[0]?.dueAt ?? null,
    }),
    refetchInterval: POLL_MS,
    staleTime: 10_000,
  });
}
