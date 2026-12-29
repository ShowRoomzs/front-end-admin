import type { DeliveryCarrier } from "@/features/order/types";

/** 송장 대행 등록의 확인 내용 */
export const SHIPMENT_NOTE_MAX = 300;

export interface ShipmentDraft {
  carrier: DeliveryCarrier | "";
  trackingNumber: string;
  note: string;
}

export const EMPTY_SHIPMENT: ShipmentDraft = {
  carrier: "",
  trackingNumber: "",
  note: "",
};
