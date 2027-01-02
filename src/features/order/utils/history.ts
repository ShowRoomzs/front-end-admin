import type { HistoryEntry } from "@/common/components/Panel/HistorySection";
import { ACTOR_LABEL } from "@/features/order/constants/labels";
import type {
  AdminOrderDetail,
  AdminOrderGroupDetail,
} from "@/features/order/types";
import { isSplitShipping } from "@/features/order/utils/shipItems";

type GroupEvent = AdminOrderGroupDetail["history"][number];

/** 그 송장의 기록 — 이력의 내용에 송장번호가 들어 있다 */
export const findParcelEvent = (
  group: AdminOrderGroupDetail,
  eventType: string,
  trackingNumber: string
) =>
  group.history.find(
    (event) =>
      event.eventType === eventType && event.detail?.includes(trackingNumber)
  );

/** 상품마다 나눠 보낸 주문은 송장번호 대신 상품 이름을 적는다 */
function eventDetail(event: GroupEvent, group: AdminOrderGroupDetail) {
  if (!isSplitShipping(group)) return event.detail;
  const parcel = group.shipments.find((row) =>
    event.detail?.includes(row.trackingNumber)
  );
  if (!parcel) return event.detail;
  const isOneOfMany =
    event.eventType === "INVOICE_REGISTERED" &&
    group.history.filter((row) => isSameRegistration(row, event)).length > 1;
  return isOneOfMany
    ? `상품별 ${group.history.filter((row) => isSameRegistration(row, event)).length}건`
    : parcel.items.map((item) => item.productName).join(", ");
}

/** 한 번에 등록한 송장들 */
const isSameRegistration = (a: GroupEvent, b: GroupEvent) =>
  a.eventType === "INVOICE_REGISTERED" &&
  a.eventType === b.eventType &&
  a.occurredAt === b.occurredAt;

/** 브랜드별 이력을 모아 최신순으로 — 브랜드가 2곳 이상이면 하위주문번호를 붙인다 */
export function orderHistory(detail: AdminOrderDetail): Array<HistoryEntry> {
  const isMulti = detail.groups.length > 1;
  return detail.groups
    .flatMap((group) =>
      // 한 번에 등록한 송장은 한 줄로
      group.history
        .filter(
          (event, index, all) =>
            !isSplitShipping(group) ||
            all.findIndex((row) => isSameRegistration(row, event)) === index ||
            event.eventType !== "INVOICE_REGISTERED"
        )
        .map((event, index) => ({
          key: `${group.deliveryGroupId}-${index}`,
          label: [
            event.label,
            eventDetail(event, group),
            isMulti && group.subOrderNumber,
          ]
            .filter(Boolean)
            .join(" · "),
          at: event.occurredAt,
          actor:
            event.actorType === "SELLER"
              ? group.brandName
              : event.actorType === "CONSUMER"
                ? `소비자 ${detail.consumer.name ?? ""}`.trim()
                : (event.actorName ??
                  ACTOR_LABEL[event.actorType] ??
                  event.actorType),
        }))
    )
    .reverse()
    .sort((a, b) => b.at.localeCompare(a.at));
}
