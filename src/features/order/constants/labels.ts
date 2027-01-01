import type {
  AdminOrderGroupSummary,
  ClaimReason,
  DeliveryCarrier,
  OperatorRefundReason,
  SellerCancelReason,
} from "@/features/order/types";

/*
  서버가 라벨을 내리지 않는 값만 여기 둔다 — 상태 · 추적 경고 · 택배사 · 환불 출처 라벨은 응답의
  `*Label` 필드를 그대로 쓴다. 아래 표는 전부 백엔드 enum의 라벨을 옮긴 것이다.
*/

/**
 * 송장 대행 등록의 택배사 — `DeliveryCarrier.selectable()`(추적 연동 업체 · 선언 순서).
 * 쿠팡택배는 추적 코드가 없어 고를 수 없고, 일양로지스는 선택지에서 빠졌다(12-20 4-5 · 이미 등록된 송장은 그대로 보인다).
 */
export const TRACKING_CARRIERS: Array<{
  value: DeliveryCarrier;
  label: string;
}> = [
  { value: "CJ", label: "CJ대한통운" },
  { value: "EPOST", label: "우체국택배" },
  { value: "HANJIN", label: "한진택배" },
  { value: "LOTTE", label: "롯데택배" },
  { value: "LOGEN", label: "로젠택배" },
  { value: "KYUNGDONG", label: "경동택배" },
  { value: "DAESIN", label: "대신택배" },
  { value: "CU", label: "CU 편의점택배" },
  { value: "GS25", label: "GS25 편의점택배" },
  { value: "HAPDONG", label: "합동택배" },
  { value: "WOORI", label: "우리택배" },
];

/** 택배사 조회 주소 — 서버 `DeliveryCarrier.trackingUrlTemplate`과 같다. 없는 택배사는 조회 링크를 두지 않는다 */
const TRACKING_URL: Partial<Record<DeliveryCarrier, string>> = {
  CJ: "https://trace.cjlogistics.com/next/tracking.html?wblNo={no}",
  LOTTE:
    "https://www.lotteglogis.com/home/reservation/tracking/linkView?InvNo={no}",
  HANJIN:
    "https://www.hanjin.com/kor/CMS/DeliveryMgr/WaybillResult.do?mCode=MN038&schLang=KR&wblnumText2={no}",
  EPOST:
    "https://service.epost.go.kr/trace.RetrieveDomRigiTraceList.comm?sid1={no}",
  KYUNGDONG: "https://kdexp.com/service/delivery/etc/delivery.do?barcode={no}",
  LOGEN: "https://www.ilogen.com/web/personal/trace/{no}",
  CU: "https://www.cupost.co.kr/postbox/delivery/localResult.cupost?invoice_no={no}",
};

export const trackingUrlOf = (
  carrier: DeliveryCarrier | null,
  trackingNumber: string
) =>
  (carrier && TRACKING_URL[carrier]?.replace("{no}", trackingNumber)) || null;

/** 운영자 사유 환불 — 06a가 받는 3종(`OperatorRefundReason`) */
export const REFUND_REASONS: Array<{
  value: OperatorRefundReason;
  label: string;
}> = [
  { value: "RECALL", label: "위해성 리콜" },
  { value: "POST_CONFIRM_DEFECT", label: "구매확정 후 하자" },
  { value: "NOT_RECEIVED", label: "상품 미수령" },
];

/** 대행 직권 취소 사유(`SellerCancelReason`) — DEFECT만 대행 조건 없이 열린다 */
export const CANCEL_REASONS: Array<{
  value: SellerCancelReason;
  label: string;
}> = [
  { value: "SOLD_OUT", label: "품절" },
  { value: "DEFECT", label: "상품 하자" },
  { value: "UNDELIVERABLE_AREA", label: "배송 불가 지역" },
  { value: "ETC", label: "기타" },
];

/** 반품 대신 열기 하자 유형 — 브랜드 귀책 사유만(`ClaimReason`) */
export const DEFECT_REASONS: Array<{ value: ClaimReason; label: string }> = [
  { value: "DAMAGED_OR_DEFECTIVE", label: "배송 상품 파손 및 불량" },
  { value: "WRONG_OR_LATE_DELIVERY", label: "오배송 및 배송 지연" },
];

/** 결제 상태(`PaymentStatus`) — 응답이 이름만 내린다 */
export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  READY: "결제 대기",
  PAID: "결제 완료",
  FAILED: "결제 실패",
  EXPIRED: "만료",
  SUPERSEDED: "대체됨",
  CANCELLED: "전체 취소",
  CANCEL_REQUESTED: "취소 요청",
  CANCELLED_MISMATCH: "불일치 자동 취소",
  CANCEL_FAILED: "취소 실패",
};

/** 이력 주체(`FulfillmentActorType`) — 브랜드는 이름으로 바꿔 적는다 */
export const ACTOR_LABEL: Record<string, string> = {
  SYSTEM: "시스템",
  SELLER: "브랜드",
  ADMIN: "운영자",
  CONSUMER: "소비자",
  TRACKER: "배송 추적",
};

/** 배송 조회가 멈춘 주문의 소비자 선택 — N은 서버 값만 쓴다(비면 「N일」) */
export const STALL_CHOICE_TEXT = {
  waiting: (days: number | null) =>
    `${days ?? "N"}일 뒤 소비자가 재발송 · 환불 선택`,
  open: "소비자가 재발송 · 환불을 고를 수 있음",
  chosen: (choiceLabel: string | null) => `소비자 선택 · ${choiceLabel ?? "—"}`,
};

/** 배송 이상 — 서버 라벨 대신 화면 용어로 적는다 */
export function issueLabel(
  group: Pick<AdminOrderGroupSummary, "status" | "trackingAlert">
) {
  if (group.status === "RETURNING") return "반송 중";
  if (group.trackingAlert === "STALLED") return "배송 조회 멈춤";
  if (group.trackingAlert === "PICKUP_UNCONFIRMED") {
    return "택배 수거 확인 필요";
  }
  return null;
}
