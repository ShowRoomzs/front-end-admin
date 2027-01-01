import dayjs from "dayjs";
import type { DeliveryCarrier } from "@/features/order/types";

/** 송장 대행 등록의 확인 내용 */
export const SHIPMENT_NOTE_MAX = 300;
export const shipmentNotePlaceholder = () =>
  `예: 브랜드가 ${dayjs().format("MM.DD")} 전화로 송장번호를 알려 줌`;

/** 한 상품의 송장 칸 */
export interface InvoiceLine {
  /** 위 상품과 같은 송장 — 켜면 적은 값 대신 위 값을 쓴다 */
  isSame: boolean;
  carrier: DeliveryCarrier | "";
  trackingNumber: string;
}

/** 둘째 상품부터는 「위와 같은 송장」이 켜진 채로 시작한다 */
export const SAME_LINE: InvoiceLine = {
  isSame: true,
  carrier: "",
  trackingNumber: "",
};

export interface ShipmentDraft {
  carrier: DeliveryCarrier | "";
  trackingNumber: string;
  /** 둘째 상품부터의 칸 — 항목 번호로 찾는다 */
  lines: Record<number, InvoiceLine>;
  note: string;
}

export const EMPTY_SHIPMENT: ShipmentDraft = {
  carrier: "",
  trackingNumber: "",
  lines: {},
  note: "",
};
