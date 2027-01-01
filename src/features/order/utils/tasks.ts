import {
  ORDER_BULK_PATH,
  orderDetailPath,
} from "@/features/order/constants/params";
import type { OrderTodo } from "@/features/order/types";

export interface OrderTaskRow {
  /** 줄을 가리키는 값 — 첫 하위주문 ID */
  key: number;
  tasks: Array<OrderTodo>;
}

export const isShipTask = (task: OrderTodo) => task.kind === "SHIP_OVERDUE";

/** 같은 공구 · 같은 기한의 늦은 주문은 한 줄로 묶는다. 돈이 나가는 일은 묶지 않는다 */
export function groupTasks(tasks: Array<OrderTodo>): Array<OrderTaskRow> {
  const rows = new Map<string, OrderTaskRow>();
  tasks.forEach((task) => {
    const key =
      isShipTask(task) && task.groupBuyId !== null
        ? [task.groupBuyId, task.dueAt].join("|")
        : `${task.kind}-${task.deliveryGroupId}`;
    const row = rows.get(key);
    if (!row) rows.set(key, { key: task.deliveryGroupId, tasks: [task] });
    // 송장이 여러 장이면 송장마다 오지만 처리는 주문 상세 한 곳에서 한다
    else if (isShipTask(task)) row.tasks.push(task);
  });
  return [...rows.values()];
}

/** 여러 건이면 한꺼번에 처리하는 화면, 한 건이면 주문 상세 */
export function taskRowPath(row: OrderTaskRow) {
  const [task] = row.tasks;
  if (row.tasks.length === 1) return orderDetailPath(task.orderId);
  const search = new URLSearchParams({
    groupBuyId: String(task.groupBuyId),
    dueAt: task.dueAt,
  });
  return `${ORDER_BULK_PATH}?${search}`;
}
