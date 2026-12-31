import { ORDER_QUERY_KEYS } from "@/features/order/constants/queryKeys";
import type {
  ClaimIssue,
  ExceptionItem,
  ExceptionKind,
  ExceptionTab,
} from "@/features/order/exceptionTypes";
import { orderDelayService } from "@/features/order/services/orderDelayService";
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

/** 예외 관리 API가 없는 서버면 null */
async function fetchKinds(tab: ExceptionTab, kinds: Array<ExceptionKind>) {
  const summary = await orderExceptionService.getSummary();
  if (!summary) return null;
  const { kindCounts } = summary;
  const lists = await Promise.all(
    kinds
      .filter((kind) => (kindCounts[kind] ?? 0) > 0)
      .map((kind) => orderExceptionService.getAll(tab, kind))
  );
  return lists.flat();
}

interface Tasks {
  orders: Array<ExceptionItem>;
  inspects: Array<ClaimIssue>;
}

const toTasks = <T extends ClaimIssue>(items: Array<T>) =>
  items
    .filter((item) => item.actOnBehalfAvailable)
    .sort((a, b) => (a.dueAt ?? "").localeCompare(b.dueAt ?? ""));

async function fetchTasks(): Promise<Tasks> {
  const items = await fetchKinds("DELAY", TASK_KINDS);
  if (!items) {
    const [orders, inspects] = await Promise.all([
      orderDelayService.getOrderDelays(),
      orderDelayService.getInspectDelays(),
    ]);
    return { orders: toTasks(orders), inspects: toTasks(inspects) };
  }
  const isInspect = (item: ExceptionItem) => item.kind === "INSPECT_OVERDUE";
  return {
    orders: toTasks(items.filter((item) => !isInspect(item))),
    inspects: toTasks(items.filter(isInspect)),
  };
}

function useTasks<T>(select: (tasks: Tasks) => T) {
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.TASKS],
    queryFn: fetchTasks,
    select,
    refetchInterval: POLL_MS,
    staleTime: 10_000,
  });
}

const orderTasks = (tasks: Tasks) => tasks.orders;
const inspectTasks = (tasks: Tasks) => tasks.inspects;

/** 주문 관리의 처리할 일 — 발송 기한 지남 · 취소 요청 미응답(기한 가까운 순). 왼쪽 메뉴 숫자와 같다 */
export const useOrderTasks = () => useTasks(orderTasks);
/** 반품·교환의 처리할 일 가운데 검수 기한 지남 */
export const useInspectTasks = () => useTasks(inspectTasks);

const byGroupId = (items: Array<ExceptionItem>) =>
  new Map(items.map((item) => [item.deliveryGroupId, item]));

async function fetchOrderIssues(kind: "DELIVERY" | "SHIP" | undefined) {
  if (kind === "SHIP") {
    const items = await fetchKinds("DELAY", ["SHIP_OVERDUE"]);
    if (items) return items;
    const delays = await orderDelayService.getOrderDelays();
    return delays.filter((item) => item.kind === "SHIP_OVERDUE");
  }
  // API가 없는 서버는 배송 이상 문장을 주지 않는다. 배송 이상 줄은 주문 목록이 따로 준다
  return (await fetchKinds("DELIVERY", ISSUE_KINDS)) ?? [];
}

/** 배송 이상 · 발송 기한 지남 — 하위주문마다 다음에 일어날 일을 서버 문장으로 붙인다 */
export function useOrderIssues(kind: "DELIVERY" | "SHIP" | undefined) {
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.ISSUES, kind],
    queryFn: () => fetchOrderIssues(kind),
    select: byGroupId,
    enabled: kind !== undefined,
    staleTime: 10_000,
  });
}

type ClaimIssueKind =
  "COLLECTION_UNSCANNED" | "INSPECT_OVERDUE" | "RESHIP_DELAYED";

async function fetchClaimIssues(
  kind: ClaimIssueKind
): Promise<Array<ClaimIssue> | null> {
  const tab = kind === "COLLECTION_UNSCANNED" ? "DELIVERY" : "DELAY";
  const items = await fetchKinds(tab, [kind]);
  if (items || kind !== "INSPECT_OVERDUE") return items;
  return orderDelayService.getInspectDelays();
}

const byClaimId = (items: Array<ClaimIssue> | null) => {
  if (!items) return null;
  const map = new Map<number, ClaimIssue>();
  items.forEach((item) => {
    if (item.claimId !== null) map.set(item.claimId, item);
  });
  return map;
};

/**
 * 반품·교환에서 늦어진 건 — 회수 송장 기록 없음 · 검수 기한 지남 · 재발송 기한 지남.
 * 예외 관리 API가 없는 서버는 검수 말고는 어떤 건이 늦었는지 주지 않는다 — 그때 `data`는 null이다.
 */
export function useClaimIssues(kind: ClaimIssueKind | undefined) {
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.ISSUES, kind],
    queryFn: () => fetchClaimIssues(kind as ClaimIssueKind),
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
