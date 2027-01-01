import type { DueUnit } from "@/common/utils/dueText";
import type {
  AdminGroupBuyDetail,
  AdminGroupBuyListItem,
  AdminGroupBuyQueue,
  GroupBuyActorType,
  GroupBuyPostStatus,
} from "@/features/groupBuy/types";

export type Detail = AdminGroupBuyDetail;

/** 시안 rev.7 조치명 — 「숨김」을 「노출 중지」로 통일했다(버튼 · 모달 · 배지 · 이력 · 안내문) */
export const POST_SUSPENDED_LABEL = "노출 중지";

export const isPostExposureSuspended = (status: GroupBuyPostStatus) =>
  status === "EXPOSURE_SUSPENDED";

export const ACTOR_LABEL: Record<GroupBuyActorType, string> = {
  SELLER: "브랜드",
  CREATOR: "인플루언서",
  ADMIN: "운영팀",
  SYSTEM: "시스템",
};

export const count = (value: number) => value.toLocaleString("ko-KR");

// ── 지금 할 일 ────────────────────────────────────────

export const TASK_LABEL: Record<AdminGroupBuyQueue, string> = {
  OPEN_REVIEW: "오픈 승인",
  APPEAL_REVIEW: "의견 검토",
  SUSPEND_REQUEST: "중단 요청",
  EARLY_CLOSE_REQUEST: "조기 마감 요청",
  POST_FIX_REVIEW: "게시물 수정 확인",
};

export const isSelling = ({ groupBuy }: Detail) =>
  groupBuy.status === "IN_PROGRESS" ||
  groupBuy.status === "SUSPENSION_SCHEDULED";

/** 서버 할 일 판정과 같다 */
export function taskOf(detail: Detail): AdminGroupBuyQueue | null {
  const { openReview, activeRequest, adminSuspension, post } = detail;
  if (activeRequest) {
    return activeRequest.type === "SUSPEND"
      ? "SUSPEND_REQUEST"
      : "EARLY_CLOSE_REQUEST";
  }
  if (openReview) return "OPEN_REVIEW";
  if (
    adminSuspension &&
    (adminSuspension.appeal || adminSuspension.appealDeadlinePassed)
  ) {
    return "APPEAL_REVIEW";
  }
  if (isSelling(detail) && post.hidden?.fixedAt) return "POST_FIX_REVIEW";
  return null;
}

export function taskDueAt(detail: Detail): string | null {
  switch (taskOf(detail)) {
    case "OPEN_REVIEW":
      return detail.openReview?.dueAt ?? null;
    case "APPEAL_REVIEW":
      return detail.adminSuspension?.executeScheduledAt ?? null;
    case "POST_FIX_REVIEW":
      return detail.post.hidden?.dueAt ?? null;
    default:
      return detail.activeRequest?.dueAt ?? null;
  }
}

/** 의견 검토만 달력 날짜(예고한 중단 시각)이고 나머지는 영업일 기한이다 */
export const taskDueUnit = (task: AdminGroupBuyQueue | null): DueUnit =>
  task === "APPEAL_REVIEW" ? "day" : "business";

// ── 판매 ──────────────────────────────────────────────

/** 팔린 개수. 열린 적이 없으면 null */
export const soldQuantity = ({ sales }: Detail) => sales?.quantity ?? null;

export const salesAmount = ({ sales }: Detail) => sales?.amount ?? null;

export const orderCount = ({ sales, afterEnd, closure }: Detail) =>
  sales?.orderCount ??
  afterEnd?.orderClosure?.totalCount ??
  closure?.acceptedOrderCount ??
  null;

/** 열린 적이 있는 공구만 판매 현황이 있다 */
export const hasOpened = ({ groupBuy }: Detail) =>
  !["PREPARING", "READY", "TERMINATED"].includes(groupBuy.status) &&
  (groupBuy.status !== "SUSPENDED" || groupBuy.openedAt !== null);

// ── 목록 상태 ─────────────────────────────────────────

export function sellingStatus(item: AdminGroupBuyListItem): string {
  if (item.status === "SUSPENSION_SCHEDULED") return "중단 예정";
  return isPostExposureSuspended(item.postStatus)
    ? POST_SUSPENDED_LABEL
    : "판매 중";
}

/**
 * 주문이 모두 종결돼 정산 관리로 넘어갔는가. 미종결이 남았거나(UNCLOSED_ORDERS)
 * 판매 포트가 비어 셀 수 없으면(CLOSURE_UNKNOWN) 아직 남은 주문을 기다리는 중이다.
 */
export function settlementTransferred(detail: Detail): boolean {
  if (detail.groupBuy.status === "SETTLED") {
    return true;
  }
  const settlement = detail.afterEnd?.settlement;
  // 정산 행이 생겼으면 이관된 것이다(정산은 주문이 모두 종결된 뒤에만 생긴다 · 58 계획 5-23)
  if (settlement?.settlementId != null) {
    return true;
  }
  const closure = detail.afterEnd?.orderClosure;
  if (!settlement || !closure) {
    return false;
  }
  return (
    closure.unclosedCount === 0 &&
    !settlement.blockers.includes("UNCLOSED_ORDERS") &&
    !settlement.blockers.includes("CLOSURE_UNKNOWN")
  );
}
