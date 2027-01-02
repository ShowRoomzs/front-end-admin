import type { HistoryEntry } from "@/common/components/Panel/HistorySection";
import { PENDING_TARGET_PATHS } from "@/features/consumer/constants/detail";
import type { ConsumerStatus } from "@/features/consumer/types/consumer";
import type {
  ConsumerDetail,
  ConsumerHistoryItem,
  ConsumerRecentInquiry,
  ConsumerRecentOrder,
  PendingChipTarget,
} from "@/features/consumer/types/consumerDetail";
import type {
  AdminMemberTodo,
  MemberListStatus,
} from "@/features/memberShared/types";
import {
  historyActor,
  MEMBER_HISTORY_LABELS,
} from "@/features/memberShared/utils/history";
import { memberTasks, todoLabel } from "@/features/memberShared/utils/tasks";

/** 휴면으로 바뀌는 길이 아직 없어 활성으로 본다 */
export function consumerStatus(status: ConsumerStatus): MemberListStatus {
  return status === "NORMAL" || status === "DORMANT" ? "ACTIVE" : status;
}

/** 휴대폰은 뒤 4자리로만 찾는다 — 다른 검색어는 번호에 칠하지 않는다 */
export const phoneKeyword = (keyword: string) =>
  /^\d{4}$/.test(keyword.trim()) ? keyword.trim() : "";

/** mm:ss — 다시 가려질 때까지 */
export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  return [Math.floor(safe / 60), safe % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}

// ── 다른 관리 화면으로 가는 주소 ─────────────────────────────

const listPath = (target: PendingChipTarget, query: Record<string, string>) =>
  `${PENDING_TARGET_PATHS[target]}?${new URLSearchParams(query)}`;

/** 이 소비자의 것만 거른 목록 */
export const consumerListPath = (target: PendingChipTarget, userId: number) =>
  listPath(target, { userId: String(userId) });

export const orderPath = (orderId: number) =>
  listPath("ORDERS", { orderId: String(orderId) });

export const inquiryPath = (inquiryId: number) =>
  `${PENDING_TARGET_PATHS.INQUIRIES}/${inquiryId}`;

export const recentInquiryPath = (row: ConsumerRecentInquiry) =>
  row.kind === "PRODUCT"
    ? `${PENDING_TARGET_PATHS.PRODUCT_INQUIRIES}/${row.inquiryId}`
    : inquiryPath(row.inquiryId);

// ── 최근 주문 ─────────────────────────────────────────────

export const orderProduct = (order: ConsumerRecentOrder) =>
  order.groups[0]?.itemSummary ?? order.orderNumber;

/** 브랜드가 여럿인 주문은 「글로우랩 외 1곳」 */
export function orderBrand(order: ConsumerRecentOrder): string {
  const [first, ...rest] = order.groups;
  if (!first) return "—";
  return rest.length > 0
    ? `${first.brandName} 외 ${rest.length}곳`
    : first.brandName;
}

/** 환불이 실패한 주문 — 다른 상태보다 먼저 알린다 */
export const isRefundFailed = (order: ConsumerRecentOrder) =>
  order.groups.some((group) => group.refund?.status === "FAILED");

/** 반품·교환이 있으면 그 상태(「반품완료」), 없으면 배송 상태 */
export function orderStatus(order: ConsumerRecentOrder): string {
  if (isRefundFailed(order)) return "환불 실패";
  const group = order.groups[0];
  return group?.claim?.label ?? group?.statusLabel ?? "—";
}

// ── 문의 ─────────────────────────────────────────────────

/** 상태 이름은 1:1 문의 화면과 같게 — 서버는 「답변 대기」로 준다 */
export const inquiryStatus = (row: ConsumerRecentInquiry) =>
  row.status === "ANSWERED" ? "답변 완료" : "접수";

/** 1:1 문의 · 상품 문의 건수 — 서버가 나눠 주지 않아(AF-51) 전부 받았을 때만 센다 */
export function inquiryCounts(detail: ConsumerDetail) {
  const { total, content } = detail.recentInquiries;
  if (total > content.length) return null;
  const product = content.filter((row) => row.kind === "PRODUCT").length;
  return { product, oneToOne: content.length - product };
}

/** 지금 정지에 대한 이의 신청 — 최신 것 하나 */
export const latestAppeal = (detail: ConsumerDetail) =>
  detail.statusCard.sanction?.appealInquiries[0] ?? null;

// ── 할 일 ─────────────────────────────────────────────────

/** 검수 대기는 반품인지 교환인지 적는다. 재발송은 교환에만 있다 */
function consumerTodoLabel(detail: ConsumerDetail, todo: AdminMemberTodo) {
  if (todo.key === "RESHIP_PENDING") return "교환 재발송 대기";
  if (todo.key !== "INSPECTION_PENDING") return todoLabel(todo);
  const claim = detail.recentClaims.content.find(
    (row) => row.claimId === todo.targetId
  );
  return `${claim?.typeLabel ?? "반품·교환"} 검수 대기`;
}

/** 할 일 — 이의 신청은 이용 정지 칸에 따로 나온다 */
export const consumerTasks = (detail: ConsumerDetail) =>
  memberTasks(
    detail.todos.filter((todo) => todo.key !== "SANCTION_APPEAL_REVIEW"),
    detail.nickname,
    (todo) => consumerTodoLabel(detail, todo)
  );

/** 이의 신청을 검토할 기한 */
export const appealDueAt = (detail: ConsumerDetail) =>
  detail.todos.find((todo) => todo.key === "SANCTION_APPEAL_REVIEW")?.dueAt;

// ── 처리 이력 ───────────────────────────────────────────────

const HISTORY_LABELS: Record<string, string> = {
  ...MEMBER_HISTORY_LABELS,
  PRIVACY_UNMASKED: "가린 정보 보기",
  SIGNED_UP: "회원 가입",
  WITHDRAWN: "회원 탈퇴",
  APPEAL_RECEIVED: "이의 신청 접수",
};
/** 이름 뒤에 사유를 붙이는 기록 */
const WITH_REASON = ["SUSPENDED", "PRIVACY_UNMASKED"];

export function consumerHistoryEntry(
  item: ConsumerHistoryItem,
  index: number
): HistoryEntry {
  const isAutoRelease =
    item.eventType === "SUSPENSION_RELEASED" && item.actorType === "SYSTEM";
  const label = isAutoRelease
    ? "정지 기간이 종료돼 자동 해제"
    : (HISTORY_LABELS[item.eventType] ?? item.label);
  return {
    key: `${item.historyId ?? item.eventType}-${item.occurredAt}-${index}`,
    label:
      WITH_REASON.includes(item.eventType) && item.detail
        ? // 정지 기록은 「반품 남용 — 상세 사유」로 온다. 상세 사유는 이용 정지 칸에서 본다
          `${label} · ${item.detail.split(" — ")[0]}`
        : label,
    at: item.occurredAt,
    actor: historyActor(item, "소비자"),
  };
}
