import type { ExceptionItem } from "@/features/order/exceptionTypes";
import {
  ORDER_BULK_PATH,
  orderDetailPath,
} from "@/features/order/constants/params";
import type { TaskOrder } from "@/features/order/hooks/useOrderTasks";

export interface OrderTaskRow {
  /** 줄을 가리키는 값 — 첫 하위주문 ID */
  key: number;
  tasks: Array<ExceptionItem>;
  /** 첫 주문 — 아직 못 받았거나 조건에 맞지 않으면 없다 */
  first: TaskOrder | undefined;
  groupBuyTitle: string | null;
}

export const isShipTask = (task: ExceptionItem) => task.kind === "SHIP_OVERDUE";

export const taskLabel = (task: ExceptionItem) =>
  isShipTask(task) ? "발송 기한 지남" : "취소 요청 미응답";

/** 같은 브랜드 · 같은 공구 · 같은 기한의 늦은 주문은 한 줄로 묶는다. 돈이 나가는 취소 요청은 묶지 않는다 */
export function groupTasks(
  tasks: Array<ExceptionItem>,
  orders: Map<number, TaskOrder> | undefined
): Array<OrderTaskRow> {
  const rows = new Map<string, OrderTaskRow>();
  tasks.forEach((task) => {
    const first = orders?.get(task.deliveryGroupId);
    const groupBuyTitle = first?.group.groupBuyTitle ?? null;
    const key =
      isShipTask(task) && groupBuyTitle
        ? [task.marketId, groupBuyTitle, task.dueAt].join("|")
        : `${task.kind}-${task.deliveryGroupId}`;
    const row = rows.get(key);
    if (row) row.tasks.push(task);
    else {
      rows.set(key, {
        key: task.deliveryGroupId,
        tasks: [task],
        first,
        groupBuyTitle,
      });
    }
  });
  return [...rows.values()];
}

/** 여러 건이면 한꺼번에 처리하는 화면, 한 건이면 주문 상세 */
export function taskRowPath(row: OrderTaskRow) {
  const [task] = row.tasks;
  if (row.tasks.length === 1) return orderDetailPath(task.orderId);
  const search = new URLSearchParams({
    marketId: String(task.marketId),
    title: row.groupBuyTitle ?? "",
    dueAt: task.dueAt ?? "",
  });
  return `${ORDER_BULK_PATH}?${search}`;
}
