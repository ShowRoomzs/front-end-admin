import { ORDER_QUERY_KEYS } from "@/features/order/constants/queryKeys";
import type {
  ExceptionItem,
  ExceptionKind,
} from "@/features/order/exceptionTypes";
import { orderExceptionService } from "@/features/order/services/orderExceptionService";
import { orderService } from "@/features/order/services/orderService";
import type {
  AdminOrderGroupSummary,
  AdminOrderListItem,
  AdminOrderListQuery,
} from "@/features/order/types";
import { useQuery } from "@tanstack/react-query";

/** 운영자가 대신 처리할 수 있는 유형 */
const TASK_KINDS: Array<ExceptionKind> = [
  "SHIP_OVERDUE",
  "CANCEL_REQUEST_OVERDUE",
  "INSPECT_OVERDUE",
];
const ISSUE_KINDS: Array<ExceptionKind> = [
  "PICKUP_UNCONFIRMED",
  "TRACKING_STALLED",
  "RETURNING",
];
const POLL_MS = 60_000;

async function fetchKinds(
  tab: ExceptionItem["tab"],
  kinds: Array<ExceptionKind>
) {
  const { kindCounts } = await orderExceptionService.getSummary();
  const lists = await Promise.all(
    kinds
      .filter((kind) => (kindCounts[kind] ?? 0) > 0)
      .map((kind) => orderExceptionService.getAll(tab, kind))
  );
  return lists.flat();
}

async function fetchTasks() {
  const items = await fetchKinds("DELAY", TASK_KINDS);
  return items
    .filter((item) => item.actOnBehalfAvailable)
    .sort((a, b) => (a.dueAt ?? "").localeCompare(b.dueAt ?? ""));
}

function useTasks<T>(select: (items: Array<ExceptionItem>) => T) {
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.TASKS],
    queryFn: fetchTasks,
    select,
    refetchInterval: POLL_MS,
    staleTime: 10_000,
  });
}

const orderTasks = (items: Array<ExceptionItem>) =>
  items.filter((item) => item.kind !== "INSPECT_OVERDUE");
const inspectTasks = (items: Array<ExceptionItem>) =>
  items.filter((item) => item.kind === "INSPECT_OVERDUE");

/** 주문 관리의 처리할 일 — 발송 기한 지남 · 취소 요청 미응답(기한 가까운 순). 왼쪽 메뉴 숫자와 같다 */
export const useOrderTasks = () => useTasks(orderTasks);
/** 반품·교환의 처리할 일 가운데 검수 기한 지남 */
export const useInspectTasks = () => useTasks(inspectTasks);

const byGroupId = (items: Array<ExceptionItem>) =>
  new Map(items.map((item) => [item.deliveryGroupId, item]));

/** 배송 이상 · 발송 기한 지남 — 하위주문마다 다음에 일어날 일을 서버 문장으로 붙인다 */
export function useOrderIssues(kind: "DELIVERY" | "SHIP" | undefined) {
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.ISSUES, kind],
    queryFn: () =>
      kind === "SHIP"
        ? fetchKinds("DELAY", ["SHIP_OVERDUE"])
        : fetchKinds("DELIVERY", ISSUE_KINDS),
    select: byGroupId,
    enabled: kind !== undefined,
    staleTime: 10_000,
  });
}

const byClaimId = (items: Array<ExceptionItem>) => {
  const map = new Map<number, ExceptionItem>();
  items.forEach((item) => {
    if (item.claimId !== null) map.set(item.claimId, item);
  });
  return map;
};

/** 반품·교환에서 늦어진 건 — 회수 송장 기록 없음 · 검수 기한 지남 · 재발송 기한 지남 */
export function useClaimIssues(
  kind:
    "COLLECTION_UNSCANNED" | "INSPECT_OVERDUE" | "RESHIP_DELAYED" | undefined
) {
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.ISSUES, kind],
    queryFn: () =>
      fetchKinds(kind === "COLLECTION_UNSCANNED" ? "DELIVERY" : "DELAY", [
        kind as ExceptionKind,
      ]),
    select: byClaimId,
    enabled: kind !== undefined,
    staleTime: 10_000,
  });
}

export interface TaskOrder {
  order: AdminOrderListItem;
  group: AdminOrderGroupSummary;
}

type TaskFilter = Pick<
  AdminOrderListQuery,
  "groupBuyId" | "creatorId" | "userId" | "paymentMethod"
>;

/** 예외 목록에는 받는 사람 · 공구가 없어 같은 브랜드의 보내지 않은 주문을 받아 하위주문 ID로 맞춘다 */
async function fetchTaskOrders(
  tasks: Array<ExceptionItem>,
  filter: TaskFilter
) {
  const found = new Map<number, TaskOrder>();
  const marketIds = [...new Set(tasks.map((task) => task.marketId))];
  await Promise.all(
    marketIds.map(async (marketId) => {
      const left = new Set(
        tasks
          .filter((task) => task.marketId === marketId)
          .map((task) => task.deliveryGroupId)
      );
      for (const status of ["PREPARING", "NEW"] as const) {
        for (let page = 1; left.size > 0; page += 1) {
          const data = await orderService.getList({
            ...filter,
            marketId,
            status,
            sort: "PAID_ASC",
            page,
            size: 100,
          });
          data.content.forEach((order) =>
            order.groups.forEach((group) => {
              if (left.delete(group.deliveryGroupId)) {
                found.set(group.deliveryGroupId, { order, group });
              }
            })
          );
          if (!data.pageInfo.hasNext) break;
        }
      }
    })
  );
  return found;
}

export function useTaskOrders(
  tasks: Array<ExceptionItem>,
  filter: TaskFilter = {}
) {
  return useQuery({
    queryKey: [
      ORDER_QUERY_KEYS.LIST,
      "tasks",
      tasks.map((task) => task.deliveryGroupId),
      filter,
    ],
    queryFn: () => fetchTaskOrders(tasks, filter),
    enabled: tasks.length > 0,
    staleTime: 10_000,
  });
}
