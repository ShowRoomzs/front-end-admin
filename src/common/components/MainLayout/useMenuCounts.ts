import type { MenuCount } from "@/common/types/menu";
import { BRAND_MEMBER_QUERY_KEYS } from "@/features/brandMember/constants/params";
import { adminBrandService } from "@/features/brandMember/services/adminBrandService";
import { useClaimTaskCount } from "@/features/claim/hooks/useClaimTasks";
import {
  useGetAdminBadges,
  useGetAdminHome,
} from "@/features/home/hooks/useAdminHome";
import { INFLUENCER_MEMBER_QUERY_KEYS } from "@/features/influencerMember/constants/params";
import { adminCreatorService } from "@/features/influencerMember/services/adminCreatorService";
import type { MemberListParams } from "@/features/memberShared/types";
import { useOrderTasks } from "@/features/order/hooks/useOrderTasks";
import { PRODUCT_LIST_QUERY_KEY } from "@/features/product/constants/queryKey";
import { PRODUCT_LIST_DEFAULTS } from "@/features/product/constants/params";
import { productService } from "@/features/product/services/productService";
import { useActiveRefunds } from "@/features/refund/hooks/useRefundTasks";
import { SETTLEMENT_QUERY_KEYS } from "@/features/settlement/constants/params";
import { adminSettlementService } from "@/features/settlement/services/adminSettlementService";
import type { SettlementListParams } from "@/features/settlement/types";
import { useQuery } from "@tanstack/react-query";

/** 홈 할 일의 큐 코드 → 메뉴 `id`. 실패 · 기한 지남이 있는 메뉴를 빨강으로 그릴 때 쓴다 */
const QUEUE_MENU_ID: Record<string, string> = {
  BRAND_APPLICATION: "brand-application",
  CREATOR_APPLICATION: "influencer-application",
  CHANGE_REQUEST: "change-request",
  OPEN_REVIEW: "group-buy",
  SUSPEND_REQUEST: "group-buy",
  EARLY_CLOSE_REQUEST: "group-buy",
  APPEAL_REVIEW: "group-buy",
  PROCESSING_DELAY: "order",
  DELIVERY_EXCEPTION: "order",
  ORDER_PROCESSING_DELAY: "order",
  EXCHANGE_INSPECTION_OVERDUE: "claim",
  CLAIM_DISPUTE: "claim",
  REFUND_FAILED: "refund",
  REFUND_EXECUTION: "refund",
  REFUND_TRANSFER: "refund",
  PAYOUT_FAILED: "settlement",
  CLAWBACK_UNRECOVERABLE: "settlement",
  TAX_INVOICE_ISSUE: "settlement",
  TAX_INVOICE_VERIFY: "settlement",
  INQUIRY: "inquiry",
  POST_REPORT: "post",
};

const WITHDRAWAL_COUNT_PARAMS: MemberListParams = {
  tab: "WITHDRAWAL_PENDING",
  keyword: "",
  page: 1,
  size: 1,
};
const PRODUCT_COUNT_PARAMS = { ...PRODUCT_LIST_DEFAULTS, size: 1 };
const RECEIPT_COUNT_PARAMS: SettlementListParams = {
  tab: "CASH_RECEIPT_OVERDUE",
  keyword: "",
  sort: "",
  marketId: "",
  creatorId: "",
  page: 1,
  size: 1,
};
const COUNT_STALE_MS = 60_000;

/**
 * 왼쪽 메뉴 숫자 — 메뉴 `id`마다 처리할 일의 수.
 *
 * 대부분 `GET /v1/admin/badges`(홈 할 일과 같은 계산 · 30초마다) 하나로 채운다. 서버가 나눠 주지 않는 것만
 * 각 화면이 쓰는 값을 함께 쓴다 — 주문 · 반품·교환 · 환불, 탈퇴 대기(AF-34), 상품 재검토 대기.
 * 처리하는 화면은 「처리할 일」 숫자가 여기와 같아야 한다(AJ-64 ③).
 */
export function useMenuCounts(): Partial<Record<string, MenuCount>> {
  const { data: badges } = useGetAdminBadges();
  // 빨강 판정용 — 배지 응답에는 급한 정도가 없다(AI-22). 홈 화면과 같은 캐시(5분)를 쓴다
  const { data: home } = useGetAdminHome();
  const { data: orderTasks } = useOrderTasks();
  const claimTaskCount = useClaimTaskCount();
  const { data: refunds } = useActiveRefunds();

  const hasWithdrawal = (badges?.members.todo ?? 0) > 0;
  const { data: brandWithdrawal } = useQuery({
    queryKey: [BRAND_MEMBER_QUERY_KEYS.LIST, "withdrawal-count"],
    queryFn: () => adminBrandService.getList(WITHDRAWAL_COUNT_PARAMS),
    select: (list) => list.summary.withdrawalPending,
    enabled: hasWithdrawal,
    staleTime: COUNT_STALE_MS,
  });
  const { data: influencerWithdrawal } = useQuery({
    queryKey: [INFLUENCER_MEMBER_QUERY_KEYS.LIST, "withdrawal-count"],
    queryFn: () => adminCreatorService.getList(WITHDRAWAL_COUNT_PARAMS),
    select: (list) => list.summary.withdrawalPending,
    enabled: hasWithdrawal,
    staleTime: COUNT_STALE_MS,
  });
  const { data: productReview } = useQuery({
    queryKey: [PRODUCT_LIST_QUERY_KEY, "review-count"],
    queryFn: () => productService.getProductList(PRODUCT_COUNT_PARAMS),
    select: (list) => list.displayStatusCounts.pendingReview,
    staleTime: COUNT_STALE_MS,
  });

  // 서버 배지에는 현금영수증 요청이 없다
  const { data: overdueReceipts } = useQuery({
    queryKey: [SETTLEMENT_QUERY_KEYS.LIST, "receipt-count"],
    queryFn: () =>
      adminSettlementService.getCashReceiptOverdueList(RECEIPT_COUNT_PARAMS),
    select: (list) => list.pageInfo.totalResults,
    staleTime: COUNT_STALE_MS,
  });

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

  // 제출 기한이 지난 것만 온다
  if (overdueReceipts) urgentIds.add("settlement");

  const counts: Record<string, number | undefined> = {
    "brand-application": badges?.onboarding.brand,
    "influencer-application": badges?.onboarding.creator,
    "change-request": badges?.onboarding.changeRequests,
    brand: hasWithdrawal ? brandWithdrawal : 0,
    influencer: hasWithdrawal ? influencerWithdrawal : 0,
    product: productReview,
    contract: badges?.contracts,
    "group-buy": badges?.groupBuys,
    order: orderTasks?.length,
    claim: claimTaskCount,
    refund: refunds?.tasks.length,
    settlement: badges && badges.settlements + (overdueReceipts ?? 0),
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
