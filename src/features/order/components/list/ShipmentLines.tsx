import type { AdminOrderGroupSummary } from "@/features/order/types";
import {
  formatInvoice,
  formatShortDateTime,
} from "@/features/order/utils/format";
import type { ReactNode } from "react";

/** 송장마다 한 줄 — 여러 장이면 어느 상품의 송장인지도 적는다 */
export function ShipmentLines(props: {
  group: AdminOrderGroupSummary;
  render: (row: { invoice: string; last: string; names: string }) => ReactNode;
}) {
  const { group, render } = props;
  const rows = group.shipments.length > 0 ? group.shipments : [group];
  return rows.map((row, index) => (
    <span key={index} className="block truncate">
      {render({
        invoice: invoiceText(row),
        last: row.lastTrackingAt
          ? [formatShortDateTime(row.lastTrackingAt), row.lastTrackingLabel]
              .filter(Boolean)
              .join(" · ")
          : "아직 기록 없음",
        names: "itemNames" in row ? row.itemNames.join(", ") : "",
      })}
    </span>
  ));
}

function invoiceText(row: {
  carrierLabel: string | null;
  trackingNumber: string | null;
}) {
  return (
    [row.carrierLabel, row.trackingNumber && formatInvoice(row.trackingNumber)]
      .filter(Boolean)
      .join(" ") || "—"
  );
}
