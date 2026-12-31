import { apiInstance } from "@/common/lib/apiInstance";
import type { PageResponse } from "@/common/types/page";
import { parseServerDateTime } from "@/common/utils/formatDate";
import { paramsToSearchParams } from "@/common/utils/paramsToSearchParams";
import type { ClaimDetail, ClaimListItem } from "@/features/claim/types";
import { claimFrom } from "@/features/claim/utils/params";
import type {
  ClaimIssue,
  ExceptionItem,
} from "@/features/order/exceptionTypes";
import type {
  AdminOrderDetail,
  AdminOrderListItem,
} from "@/features/order/types";

/*
  예외 관리 API를 없앤 서버(백엔드 68 · AH-18)에서 늦어진 일을 찾는다.
  후보는 주문 · 반품·교환 목록에서 고르고, 목록에 없는 자동 알림 횟수와 응답 기한은 상세에서 읽는다.
  서버는 상세를 열 때마다 개인정보 조회 기록을 남긴다(AF-42) — 한 번 받은 상세를 한동안 다시 쓴다.
*/

const PAGE_SIZE = 100;
const DETAIL_TTL_MS = 30 * 60_000;
const DETAIL_CONCURRENCY = 5;
/** 자동 알림에 이만큼 답이 없으면 운영자가 대신 처리한다(AH-18) */
const NOTICE_LIMIT = 3;

const isPast = (at: string | null | undefined): at is string =>
  !!at && parseServerDateTime(at).isBefore(new Date());

async function fetchAll<T>(path: string, query: object) {
  const items: Array<T> = [];
  for (let page = 1; ; page += 1) {
    const { data } = await apiInstance.get<PageResponse<T>>(path, {
      params: paramsToSearchParams({ ...query, page, size: PAGE_SIZE }),
      suppressErrorToast: true,
    });
    items.push(...data.content);
    if (!data.pageInfo.hasNext) return items;
  }
}

/** 상세에서 쓸 값만 뽑아 들고 있는다. 후보에서 빠진 것은 버리고, 실패한 것은 다음에 다시 받는다 */
function createDetailReader<D, T>(base: string, pick: (detail: D) => T) {
  const saved = new Map<number, { at: number; value: Promise<T> }>();
  const load = async (id: number) => {
    const { data } = await apiInstance.get<D>(`${base}/${id}`, {
      suppressErrorToast: true,
    });
    return pick(data);
  };

  return async (ids: Array<number>) => {
    saved.forEach(({ at }, id) => {
      if (!ids.includes(id) || Date.now() - at > DETAIL_TTL_MS) {
        saved.delete(id);
      }
    });
    const result = new Map<number, T>();
    const queue = [...ids];
    const work = async () => {
      for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
        const entry = saved.get(id) ?? { at: Date.now(), value: load(id) };
        saved.set(id, entry);
        try {
          result.set(id, await entry.value);
        } catch (error) {
          saved.delete(id);
          queue.length = 0;
          throw error;
        }
      }
    };
    await Promise.all(Array.from({ length: DETAIL_CONCURRENCY }, work));
    return result;
  };
}

const readOrders = createDetailReader(
  "/admin/orders",
  ({ groups }: AdminOrderDetail) =>
    new Map(
      groups.map(({ deliveryGroupId, marketId, ...group }) => [
        deliveryGroupId,
        {
          marketId,
          noticeCount: group.shipping.overdueNoticeCount,
          lastNoticeAt: group.shipping.lastOverdueNoticeAt,
          // 서버의 대행 표시는 상품준비중만 센다 — 신규는 알림 횟수로 본다
          canShip:
            group.status === "PREPARING"
              ? group.actions.canRegisterShipment
              : group.shipping.overdueNoticeCount >= NOTICE_LIMIT,
          respondDueAt: group.cancelRequest?.respondDueAt ?? null,
        },
      ])
    )
);

const readClaims = createDetailReader(
  "/admin/claims",
  (detail: ClaimDetail) => detail.canRefundUnanswered
);

export const orderDelayService = {
  /** 발송 기한 지남 · 취소 요청 미응답 */
  getOrderDelays: async (): Promise<Array<ExceptionItem>> => {
    const query = { tab: "ALL", sort: "PAID_ASC" };
    const found = await Promise.all([
      fetchAll<AdminOrderListItem>("/admin/orders", {
        ...query,
        shipOverdue: true,
      }),
      fetchAll<AdminOrderListItem>("/admin/orders", {
        ...query,
        cancelRequested: true,
      }),
    ]);
    const orders = new Map(
      found
        .flat()
        .filter(({ groups }) =>
          groups.some((group) => group.shipOverdue || group.cancelRequested)
        )
        .map((order) => [order.orderId, order])
    );
    const details = await readOrders([...orders.keys()]);

    return [...orders.values()].flatMap(({ orderId, orderNumber, groups }) =>
      groups.flatMap((group): Array<ExceptionItem> => {
        const detail = details.get(orderId)?.get(group.deliveryGroupId);
        if (!detail) return [];
        const base = {
          targetNumber: orderNumber,
          orderId,
          deliveryGroupId: group.deliveryGroupId,
          claimId: null,
          marketId: detail.marketId,
          brandName: group.brandName,
          basisLabel: null,
          elapsedLabel: null,
          nextStepLabel: null,
          handlerLabel: null,
        };
        if (group.shipOverdue) {
          return [
            {
              ...base,
              kind: "SHIP_OVERDUE",
              dueAt: group.shipDueAt,
              noticeCount: detail.noticeCount,
              lastNoticeAt: detail.lastNoticeAt,
              actOnBehalfAvailable: detail.canShip,
            },
          ];
        }
        if (group.cancelRequested && isPast(detail.respondDueAt)) {
          return [
            {
              ...base,
              kind: "CANCEL_REQUEST_OVERDUE",
              dueAt: detail.respondDueAt,
              noticeCount: null,
              lastNoticeAt: null,
              actOnBehalfAvailable: true,
            },
          ];
        }
        return [];
      })
    );
  },

  /** 검수 기한 지남 */
  getInspectDelays: async (): Promise<Array<ClaimIssue>> => {
    const items = await fetchAll<ClaimListItem>("/admin/claims", {
      tab: "INSPECTION",
      from: claimFrom(),
      sort: "ELAPSED_ASC",
    });
    const overdue = items.filter(({ claim }) => isPast(claim.inspectDueAt));
    const details = await readClaims(overdue.map(({ claim }) => claim.claimId));
    return overdue.map(({ claim }) => ({
      kind: "INSPECT_OVERDUE",
      claimId: claim.claimId,
      dueAt: claim.inspectDueAt,
      elapsedLabel: null,
      handlerLabel: null,
      actOnBehalfAvailable: details.get(claim.claimId) ?? false,
    }));
  },
};
