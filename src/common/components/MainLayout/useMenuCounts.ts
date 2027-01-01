import type { MenuCount } from "@/common/types/menu";
import { useClaimTaskCount } from "@/features/claim/hooks/useClaimTasks";
import {
  useGetAdminBadges,
  useGetAdminHome,
} from "@/features/home/hooks/useAdminHome";
import { useOrderTaskCount } from "@/features/order/hooks/useOrderTasks";
import { useRefundTaskCount } from "@/features/refund/hooks/useRefundTasks";

/** 홈 할 일의 큐 코드 → 메뉴 `id`. 실패 · 기한 지남이 있는 메뉴를 빨강으로 그릴 때 쓴다 */
const QUEUE_MENU_ID: Record<string, string> = {
  BRAND_APPLICATION: "brand-application",
  CREATOR_APPLICATION: "influencer-application",
  CHANGE_REQUEST: "change-request",
  OPEN_REVIEW: "group-buy",
  SUSPEND_REQUEST: "group-buy",
  EARLY_CLOSE_REQUEST: "group-buy",
  APPEAL_REVIEW: "group-buy",
  POST_FIX_REVIEW: "group-buy",
  PRODUCT_REVIEW: "product",
  ORDER_PROCESSING_DELAY: "order",
  EXCHANGE_INSPECTION_OVERDUE: "claim",
  CLAIM_DISPUTE: "claim",
  WITHDRAWN_BRAND_INSPECTION: "claim",
  REFUND_FAILED: "refund",
  REFUND_EXECUTION: "refund",
  REFUND_TRANSFER: "refund",
  PAYOUT_FAILED: "settlement",
  CLAWBACK_UNRECOVERABLE: "settlement",
  TAX_INVOICE_ISSUE: "settlement",
  TAX_INVOICE_VERIFY: "settlement",
  CREDIT_INVOICE_ISSUE: "settlement",
  CLAWBACK_DEPOSIT: "settlement",
  CASH_RECEIPT_REQUEST: "settlement",
  INQUIRY: "inquiry",
  PRODUCT_INQUIRY_DELETE: "product-inquiry",
  POST_REPORT: "post",
};

/**
 * 왼쪽 메뉴 숫자 — 메뉴 `id`마다 처리할 일의 수.
 *
 * 대부분 `GET /v1/admin/badges`(홈 할 일과 같은 계산 · 30초마다) 하나로 채운다. 거래는 배지가 한 숫자라
 * 주문 · 반품·교환 · 환불의 할 일 건수를 따로 받는다. 상세는 열 때마다 개인정보 조회 기록이 남으므로
 * 숫자를 세려고 부르지 않는다. 처리하는 화면은 「처리할 일」 숫자가 여기와 같아야 한다(AJ-64 ③).
 */
export function useMenuCounts(): Partial<Record<string, MenuCount>> {
  const { data: badges } = useGetAdminBadges();
  // 빨강 판정용 — 배지 응답에는 급한 정도가 없다(AI-22). 홈 화면과 같은 캐시(5분)를 쓴다
  const { data: home } = useGetAdminHome();
  const { data: orders } = useOrderTaskCount();
  const { data: claims } = useClaimTaskCount();
  const { data: refundCount } = useRefundTaskCount();

  const urgentIds = new Set<string>();
  home?.todo.rows.forEach((row) => {
    if (row.urgency !== "FAILED" && row.urgency !== "OVERDUE") return;
    if (row.queue === "WITHDRAWAL") {
      // 브랜드 · 인플루언서가 한 줄로 온다 — 숫자가 있는 쪽에 단다
      urgentIds.add("brand");
      urgentIds.add("influencer");
    } else if (row.queue.startsWith("CONTRACT_")) {
      urgentIds.add("contract");
    } else if (QUEUE_MENU_ID[row.queue]) {
      urgentIds.add(QUEUE_MENU_ID[row.queue]);
    }
  });

  const counts: Record<string, number | undefined> = {
    "brand-application": badges?.onboarding.brand,
    "influencer-application": badges?.onboarding.creator,
    "change-request": badges?.onboarding.changeRequests,
    brand: badges?.members.brandWithdrawalPending,
    influencer: badges?.members.creatorWithdrawalPending,
    product: badges?.products,
    contract: badges?.contracts,
    "group-buy": badges?.groupBuys,
    order: orders?.count,
    claim: claims?.count,
    refund: refundCount,
    settlement: badges?.settlements,
    inquiry: badges?.cs.inquiries,
    "product-inquiry": badges?.cs.productInquiryDeleteRequests,
    // 할 일 합계에는 들지 않는다(AJ-49). 「이슈·스레드」에는 숫자를 두지 않는다
    channel: badges?.posts.threads,
    post: badges?.posts.general,
  };

  return Object.fromEntries(
    Object.entries(counts).map(([id, count]) => [
      id,
      { count: count ?? 0, isUrgent: urgentIds.has(id) },
    ])
  );
}
