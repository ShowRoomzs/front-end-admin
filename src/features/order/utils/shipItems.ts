import {
  type InvoiceLine,
  SAME_LINE,
} from "@/features/order/constants/shipment";
import type {
  AdminOrderGroupDetail,
  DeliveryCarrier,
} from "@/features/order/types";

/** 아직 보내지 않은 상품 */
export interface ShipItem {
  /** 하위주문 안의 순번(1부터) — 서버가 송장을 상품에 붙일 때 쓰는 번호. 취소된 상품도 센다 */
  itemNo: number;
  /** 옵션까지 적은 이름 */
  name: string;
  productName: string;
  quantity: number;
}

/** 송장 한 장 */
export interface Parcel {
  carrier: DeliveryCarrier | "";
  trackingNumber: string;
  /** 비우면 보내지 않은 상품 전부 */
  itemNos?: Array<number>;
}

export const onlyDigits = (value: string) => value.replace(/\D/g, "");

/**
 * 송장을 나눠 적을 수 있는 상품 — 서버 송장에 든 상품과 이 화면에서 방금 보낸 것(`sentNos`)을 뺀다.
 * 보냈다는 수보다 아는 상품이 적으면(상품이 연결되지 않은 옛 송장) 나누지 않도록 빈 배열을 준다.
 */
export function getShipItems(
  group: AdminOrderGroupDetail,
  sentNos: Array<number> = []
): Array<ShipItem> {
  const sent = new Set([
    ...sentNos,
    ...group.shipments.flatMap((row) => row.items.map((item) => item.itemNo)),
  ]);
  const knownCount = group.items.filter(
    (item, index) => item.status !== "CANCELLED" && sent.has(index + 1)
  ).length;
  if (knownCount < group.shippedItemCount) return [];
  return group.items
    .map((item, index) => ({
      itemNo: index + 1,
      productName: item.productName,
      name: [item.productName, item.optionName !== "단품" && item.optionName]
        .filter(Boolean)
        .join(" "),
      quantity: item.quantity,
      isLeft: item.status !== "CANCELLED" && !sent.has(index + 1),
    }))
    .filter((item) => item.isLeft);
}

/** 상품마다 송장이 다르거나 일부만 보낸 주문 — 배송을 송장마다 나눠 보여 준다. 송장에 든 상품을 모르면 나누지 않는다 */
export const isSplitShipping = (group: AdminOrderGroupDetail) =>
  group.shipments.length > 0 &&
  group.shipments.every((row) => row.items.length > 0) &&
  (group.shipments.length > 1 || group.shippedItemCount < group.itemCount);

/** 상품마다 적은 칸을 송장 단위로 묶는다 — 「위와 같은 송장」은 바로 위 상품의 값을 쓴다 */
export function toParcels(
  items: Array<ShipItem>,
  first: Omit<InvoiceLine, "isSame">,
  lines: Record<number, InvoiceLine>
): Array<Parcel> {
  let above = {
    carrier: first.carrier,
    trackingNumber: onlyDigits(first.trackingNumber),
  };
  if (items.length < 2) return [above];
  const parcels: Array<Required<Parcel>> = [];
  items.forEach((item, index) => {
    const line = lines[item.itemNo] ?? SAME_LINE;
    if (index > 0 && !line.isSame) {
      above = {
        carrier: line.carrier,
        trackingNumber: onlyDigits(line.trackingNumber),
      };
    }
    const { carrier, trackingNumber } = above;
    const same = parcels.find(
      (parcel) =>
        parcel.carrier === carrier && parcel.trackingNumber === trackingNumber
    );
    if (same) same.itemNos.push(item.itemNo);
    else parcels.push({ carrier, trackingNumber, itemNos: [item.itemNo] });
  });
  return parcels;
}

/** 「○○ 외 1종」 — 상품이 둘 이상인 하위주문 */
export const hasManyItems = (itemSummary: string) =>
  / 외 \d+종$/.test(itemSummary);

/** 붙여 넣은 줄을 상품에 맞춘다 — 상품 이름이 든 줄을 먼저 찾고, 없으면 적힌 순서대로 */
export function matchInvoices(
  items: Array<ShipItem>,
  rows: Array<{ invoice: string; line: string }>
): Array<string> {
  const left = [...rows];
  // 긴 이름부터 찾아야 「선크림」이 「선크림 리필」의 줄을 가져가지 않는다
  const byName = new Map<number, string>();
  [...items]
    .sort((a, b) => b.name.length - a.name.length)
    .forEach((item) => {
      const index = left.findIndex(({ line }) => line.includes(item.name));
      if (index < 0) return;
      byName.set(item.itemNo, left[index].invoice);
      left.splice(index, 1);
    });
  return items.map(
    (item) => byName.get(item.itemNo) ?? left.shift()?.invoice ?? ""
  );
}
