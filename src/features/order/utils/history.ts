import type { HistoryEntry } from "@/common/components/Panel/HistorySection";
import { ACTOR_LABEL } from "@/features/order/constants/labels";
import type { AdminOrderDetail } from "@/features/order/types";

/** 브랜드별 이력을 모아 최신순으로 — 브랜드가 2곳 이상이면 하위주문번호를 붙인다 */
export function orderHistory(detail: AdminOrderDetail): Array<HistoryEntry> {
  const isMulti = detail.groups.length > 1;
  return detail.groups
    .flatMap((group) =>
      group.history.map((event, index) => ({
        key: `${group.deliveryGroupId}-${index}`,
        label: [event.label, event.detail, isMulti && group.subOrderNumber]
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
