import type { AdminOrderGroupSummary } from "@/features/order/types";
import {
  formatInvoice,
  formatShortDateTime,
} from "@/features/order/utils/format";
import type { ReactNode } from "react";

/** 송장마다 한 줄 — 여러 장이면 어느 상품의 송장인지도 적는다. `isIssueOnly`면 이상이 생긴 송장만 */
export function ShipmentLines(props: {
  group: AdminOrderGroupSummary;
  isIssueOnly?: boolean;
  render: (row: { invoice: string; last: string; names: string }) => ReactNode;
}) {
  const { group, isIssueOnly = false, render } = props;
  // 배송 이상이면 묶음의 송장 번호가 이상이 생긴 송장이다
  const issue = isIssueOnly
    ? group.shipments.find((row) => row.trackingNumber === group.trackingNumber)
    : undefined;
  const all = group.shipments.length > 0 ? group.shipments : [group];
  const rows = issue ? [issue] : isIssueOnly ? [group] : all;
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
