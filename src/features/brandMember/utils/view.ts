import type { HistoryEntry } from "@/common/components/Panel/HistorySection";
import type {
  AdminBrandDetail,
  AdminBrandHistoryItem,
  AdminBrandWithdrawalReview,
} from "@/features/brandMember/types";
import type { WithdrawalCondition } from "@/features/memberShared/components/panel/MemberSections";
import type { MemberListStatus } from "@/features/memberShared/types";
import {
  historyActor,
  MEMBER_HISTORY_LABELS,
} from "@/features/memberShared/utils/history";
import { memberTasks } from "@/features/memberShared/utils/tasks";

export const brandTasks = (detail: AdminBrandDetail) =>
  memberTasks(detail.rail.pendingChips, detail.brandName);

export function brandStatus(detail: AdminBrandDetail): MemberListStatus {
  if (detail.memberStatus === "WITHDRAWN") return "WITHDRAWN";
  if (detail.withdrawalPending) return "WITHDRAWAL_PENDING";
  return detail.memberStatus === "SUSPENDED" ? "SUSPENDED" : "ACTIVE";
}

export function brandConditions(
  review: AdminBrandWithdrawalReview
): Array<WithdrawalCondition> {
  const counts = review.conditions;
  return [
    {
      short: "공구",
      label: "남은 공구",
      count: counts?.activeGroupBuys ?? 0,
    },
    {
      short: "계약",
      label: "남은 계약",
      count: counts?.contractsBeforeConclusion ?? 0,
    },
    {
      short: "주문",
      label: "남은 주문",
      count: counts?.unclosedOrders ?? 0,
    },
    {
      short: "정산",
      label: "남은 정산",
      count: counts?.unsettled ?? 0,
    },
  ];
}

/** 변경 요청은 무엇을 바꾸는지(`detail`)까지 — 「정산 계좌 변경 승인」 */
const CHANGE_REQUEST_LABELS: Record<string, string> = {
  CHANGE_REQUEST_RECEIVED: "변경 요청",
  CHANGE_REQUEST_APPROVED: "변경 승인",
  CHANGE_REQUEST_REJECTED: "변경 반려",
};

export function brandHistoryEntry(
  item: AdminBrandHistoryItem,
  index: number
): HistoryEntry {
  const change = CHANGE_REQUEST_LABELS[item.type];
  return {
    key: `${item.type}-${item.occurredAt}-${index}`,
    label:
      change && item.detail
        ? `${item.detail.replace(/ ?변경( 요청)?$/, "")} ${change}`
        : (MEMBER_HISTORY_LABELS[item.type] ?? item.label),
    at: item.occurredAt,
    actor: historyActor(item, "브랜드"),
  };
}
