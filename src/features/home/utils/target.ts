import { productPath } from "@/features/product/constants/params";
import type {
  AdminHomeScheduleItem,
  AdminHomeTarget,
  AdminHomeTodoRow,
} from "@/features/home/types";

/*
  할 일 행 → 어드민 화면 경로.

  서버 `target.filter`(예: `/group-buys?queue=OPEN_REVIEW`)는 서버 기준 표기라 FE 라우트와 다르다.
  그래서 **큐 코드**로 FE 목록 경로 · 쿼리를 고른다. 쿼리 키 · 값은 각 목록이 `useParams` 초기값으로
  읽는 것과 같다(refund `route` · settlement `tab` · order `tab` · contract `queue` ·
  group-buy `tab` · inquiry · product-inquiry · 입점 · 변경 요청 `status` · post `tab`).
*/
const QUEUE_PATH: Record<string, string> = {
  REFUND_FAILED: "/order/refund",
  REFUND_EXECUTION: "/order/refund?route=OPERATOR",
  REFUND_TRANSFER: "/order/refund?route=FREIGHT",
  PAYOUT_FAILED: "/settlement/group-buy?tab=PAYOUT_FAILED",
  CLAWBACK_UNRECOVERABLE: "/settlement/group-buy?tab=CLAWBACK",
  TAX_INVOICE_ISSUE: "/settlement/group-buy?tab=EVIDENCE",
  TAX_INVOICE_VERIFY: "/settlement/group-buy?tab=EVIDENCE",
  CREDIT_INVOICE_ISSUE: "/settlement/group-buy",
  CLAWBACK_DEPOSIT: "/settlement/group-buy",
  CASH_RECEIPT_REQUEST: "/settlement/group-buy",
  INQUIRY: "/support/inquiry?status=WAITING",
  PRODUCT_INQUIRY_DELETE: "/support/product-inquiry",
  // 공구 목록은 큐 필터가 없다 — 조치 필요 탭이 다섯 큐(오픈 승인 · 중단 · 조기 마감 · 소명 · 게시물 수정)를 모은다
  OPEN_REVIEW: "/group-buy?tab=ACTION_REQUIRED",
  SUSPEND_REQUEST: "/group-buy?tab=ACTION_REQUIRED",
  EARLY_CLOSE_REQUEST: "/group-buy?tab=ACTION_REQUIRED",
  APPEAL_REVIEW: "/group-buy?tab=ACTION_REQUIRED",
  POST_FIX_REVIEW: "/group-buy?tab=ACTION_REQUIRED",
  PRODUCT_REVIEW: "/product/list?displayStatus=PENDING_REVIEW",
  BRAND_APPLICATION: "/market/registration?status=PENDING",
  CREATOR_APPLICATION: "/showroom/registration?status=PENDING",
  CHANGE_REQUEST: "/market/change-requests?status=PENDING",
  // 브랜드 · 인플루언서 탈퇴를 한 줄로 센다 — 브랜드 회원 목록 「탈퇴 승인 대기」 탭(서버 AdminMemberListTab)으로 보낸다
  WITHDRAWAL: "/market/list?tab=WITHDRAWAL_PENDING",
  ORDER_PROCESSING_DELAY: "/order/list",
  EXCHANGE_INSPECTION_OVERDUE: "/order/claim",
  CLAIM_DISPUTE: "/order/claim",
  WITHDRAWN_BRAND_INSPECTION: "/order/claim",
  POST_REPORT: "/monitoring/posts?tab=REPORTED",
};

/** 큐 코드를 모를 때 — 메뉴의 첫 화면 */
const MENU_PATH: Record<string, string> = {
  ONBOARDING: "/market/registration",
  MEMBERS: "/market/list",
  CONTRACTS: "/contract",
  GROUP_BUYS: "/group-buy",
  TRANSACTIONS: "/order/list",
  SETTLEMENTS: "/settlement/group-buy",
  CS: "/support/inquiry",
  POSTS: "/monitoring/posts",
  PRODUCTS: "/product/list",
};

const CONTRACT_QUEUE_PREFIX = "CONTRACT_";

function queuePath(row: AdminHomeTodoRow) {
  if (row.queue.startsWith(CONTRACT_QUEUE_PREFIX)) {
    // 계약 조치 큐 4종(재발송 요청은 할 일에서 빠졌다 · 58 5-33) — CONTRACT_REVIEW → `/contract?queue=REVIEW`
    return `/contract?queue=${row.queue.slice(CONTRACT_QUEUE_PREFIX.length)}`;
  }
  return QUEUE_PATH[row.queue] ?? MENU_PATH[row.menu] ?? "/";
}

/** 한 건을 가리키는 대상의 상세 경로 */
function targetPath({ type, id }: AdminHomeTarget): string | null {
  if (id == null) return null;
  switch (type) {
    case "GROUP_BUY":
      return `/group-buy/${id}`;
    case "SETTLEMENT":
      return `/settlement/group-buy/${id}`;
    case "REFUND":
      return `/order/refund/${id}`;
    case "INQUIRY":
      return `/support/inquiry/${id}`;
    case "SELLER_APPLICATION":
      return `/market/registration/${id}`;
    case "CREATOR_APPLICATION":
      return `/showroom/registration/${id}`;
    case "CONTRACT":
      return `/contract/${id}`;
    case "CHANGE_REQUEST":
      return `/market/change-requests/${id}`;
    case "BRAND":
      return `/market/list/${id}`;
    case "CREATOR":
      return `/showroom/list/${id}`;
    case "PRODUCT":
      return productPath(id);
    case "CLAIM":
      return `/order/claim/${id}`;
    default:
      return null;
  }
}

/** 할 일 한 줄 — 건별 행은 상세로, 큐 행은 그 업무만 거른 목록으로 */
export function todoRowPath(row: AdminHomeTodoRow): string {
  return targetPath(row.target) ?? queuePath(row);
}

/** 일정 한 줄 — 한 건이면 상세로, 하루 한 줄로 묶은 정산 지급 · 세금계산서는 정산 목록으로 */
export function schedulePath(item: AdminHomeScheduleItem): string {
  const path = targetPath(item.target);
  if (path) return path;
  if (item.kind === "CONTRACT_SIGN_DUE") return "/contract";
  if (item.kind === "TAX_INVOICE_DUE") {
    return "/settlement/group-buy?tab=EVIDENCE";
  }
  return "/settlement/group-buy";
}
