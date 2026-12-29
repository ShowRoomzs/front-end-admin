import { describeDueDate, toKstDate } from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";
import { handlingDue, type TaskDue } from "@/features/contract/utils/view";
import type {
  AdminGroupBuyDetail,
  AdminGroupBuyListItem,
  GroupBuyActorType,
  GroupBuyPostStatus,
} from "@/features/groupBuy/types";

export type Detail = AdminGroupBuyDetail;

/** 시안 rev.7 조치명 — 「숨김」을 「노출 중지」로 통일했다(버튼 · 모달 · 배지 · 이력 · 안내문) */
export const POST_SUSPENDED_LABEL = "노출 중지";

/**
 * 노출 중지 상태인가 — 서버 main은 `EXPOSURE_SUSPENDED`, 아직 배포된 옛 서버는 `HIDDEN`을 내린다.
 * 둘 다 같은 상태로 읽어야 백엔드 배포 순서와 상관없이 화면이 깨지지 않는다.
 */
export function isPostExposureSuspended(status: GroupBuyPostStatus): boolean {
  return status === "EXPOSURE_SUSPENDED" || status === "HIDDEN";
}

/** 숫자를 읽을 때 받침이 있는가 — 영·일·삼·육·칠·팔 */
const DIGIT_HAS_FINAL = new Set(["0", "1", "3", "6", "7", "8"]);

/**
 * 목적격 조사 — 공구명 뒤 「을/를」. 공구명은 브랜드가 정하는 자유 문자열이라 고정 「를」이면
 * 「…시작 전 중단를」처럼 틀린다. 마지막 글자가 한글·숫자가 아니면 「을(를)」로 둔다.
 */
export function objectParticle(word: string): string {
  const last = word.trim().slice(-1);
  const code = last.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) {
    return (code - 0xac00) % 28 === 0 ? "를" : "을";
  }
  if (/[0-9]/.test(last)) {
    return DIGIT_HAS_FINAL.has(last) ? "을" : "를";
  }
  return "을(를)";
}

export const ACTOR_LABEL: Record<GroupBuyActorType, string> = {
  SELLER: "브랜드",
  CREATOR: "인플루언서",
  ADMIN: "운영팀",
  SYSTEM: "시스템",
};

export const count = (value: number) => value.toLocaleString("ko-KR");

// ── 지금 할 일 ────────────────────────────────────────

export type GroupBuyTask =
  "OPEN_REVIEW" | "APPEAL_REVIEW" | "SUSPEND" | "EARLY_CLOSE" | "POST_EDITED";

export const TASK_LABEL: Record<GroupBuyTask, string> = {
  OPEN_REVIEW: "오픈 승인",
  APPEAL_REVIEW: "의견 검토",
  SUSPEND: "중단 요청",
  EARLY_CLOSE: "조기 마감 요청",
  POST_EDITED: "게시물 수정 확인",
};

/** 노출을 중지한 뒤 인플루언서가 본문을 고쳤는가 */
export function isEditedAfterHidden({ post }: Detail): boolean {
  return (
    !!post.hidden &&
    !!post.lastEditedAt &&
    post.lastEditedAt > post.hidden.hiddenAt
  );
}

export const isSelling = ({ groupBuy }: Detail) =>
  groupBuy.status === "IN_PROGRESS" ||
  groupBuy.status === "SUSPENSION_SCHEDULED";

/** 앞의 넷은 서버 할 일 판정과 같다. 게시물 수정 확인은 아직 서버 할 일에 없어(AG-7) 상세에서만 나온다 */
export function taskOf(detail: Detail): GroupBuyTask | null {
  const { openReview, activeRequest, adminSuspension } = detail;
  if (activeRequest) return activeRequest.type;
  if (openReview) return "OPEN_REVIEW";
  if (
    adminSuspension &&
    (adminSuspension.appeal || adminSuspension.appealDeadlinePassed)
  ) {
    return "APPEAL_REVIEW";
  }
  if (
    isSelling(detail) &&
    isPostExposureSuspended(detail.post.status) &&
    isEditedAfterHidden(detail)
  ) {
    return "POST_EDITED";
  }
  return null;
}

/** 오픈 승인은 서버가 준 기한, 의견 검토는 예고한 중단 시각, 나머지는 들어온 날 + 3영업일 */
export function taskDue(
  detail: Detail,
  holidays: ReadonlySet<string> | null
): TaskDue | null {
  const on = (at: string, unit: "day" | "business"): TaskDue => {
    const date = toKstDate(parseServerDateTime(at));
    return { date, info: describeDueDate(date, unit, holidays) };
  };
  switch (taskOf(detail)) {
    case "OPEN_REVIEW":
      return detail.openReview && on(detail.openReview.dueAt, "business");
    case "APPEAL_REVIEW":
      return (
        detail.adminSuspension &&
        on(detail.adminSuspension.executeScheduledAt, "day")
      );
    case "SUSPEND":
    case "EARLY_CLOSE":
      return handlingDue(detail.activeRequest?.requestedAt ?? null, holidays);
    case "POST_EDITED":
      return handlingDue(detail.post.lastEditedAt, holidays);
    default:
      return null;
  }
}

// ── 판매 ──────────────────────────────────────────────

/** 계약에 적은 최소 준비 물량의 합 */
export const preparedQuantity = ({ items }: Detail) =>
  items.reduce((sum, item) => sum + (item.minQuantity ?? 0), 0);

/** 팔린 개수. 서버가 주지 않는 상태(종료 · 중단)면 null */
export const soldQuantity = ({ sales }: Detail) =>
  sales && sales.itemQuantities.reduce((sum, item) => sum + item.quantity, 0);

export const salesAmount = ({ sales, afterEnd }: Detail) =>
  sales?.amount ?? afterEnd?.settlement?.preview.provisionalSalesAmount ?? null;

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

/** 시작 전 목록 — 무엇이 남아서 아직 열지 못하는가 */
export function beforeStatus(item: AdminGroupBuyListItem): string {
  if (item.status === "READY") {
    return item.actionRequired ? "중단 요청 검토 중" : "준비 완료";
  }
  switch (item.postStatus) {
    case "NOT_WRITTEN":
    case "WRITING":
      return "게시물 등록 대기";
    case "REJECTED":
      return "게시물 다시 등록 대기";
    case "PENDING_APPROVAL":
      return "오픈 승인 대기";
    default:
      return "준비 물량 확인 대기";
  }
}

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
