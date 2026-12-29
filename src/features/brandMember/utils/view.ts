import type { HistoryEntry } from "@/common/components/Panel/HistorySection";
import {
  BRAND_CHIP_PATHS,
  CHANGE_REQUEST_PATH,
} from "@/features/brandMember/constants/params";
import type {
  AdminBrandDetail,
  AdminBrandHistoryItem,
  AdminBrandPendingChip,
  AdminBrandWithdrawalReview,
} from "@/features/brandMember/types";
import type { WithdrawalCondition } from "@/features/memberShared/components/panel/MemberSections";
import type {
  MemberTask,
  MemberTasks,
} from "@/features/memberShared/components/panel/MemberTasks";
import { threadPath } from "@/features/memberShared/constants/params";
import type { MemberListStatus } from "@/features/memberShared/types";

/** 서버 칩 → 시안의 할 일 이름. 적힌 순서대로 그린다 */
const OPERATOR_CHIPS: Record<string, string> = {
  BRAND_TAX_INVOICE_PENDING: "수수료 세금계산서 발행",
  OPERATOR_THREAD_UNREAD: "운영팀 채널 안 읽음",
};
const BRAND_CHIPS: Record<string, string> = {
  SHIP_OVERDUE: "발송 기한 경과",
  CANCEL_RESPONSE_PENDING: "취소 요청 응답 대기",
  INSPECTION_PENDING: "검수 대기",
  RESHIP_PENDING: "재발송 대기",
  SETTLEMENT_ADJUSTING: "조정 협의",
  PRODUCT_INQUIRY_UNANSWERED: "상품 문의 미답변",
};

function chipPath(chip: AdminBrandPendingChip, marketId: number) {
  if (chip.target === "THREAD") {
    return chip.threadId === null ? undefined : threadPath(chip.threadId);
  }
  const path = BRAND_CHIP_PATHS[chip.target as keyof typeof BRAND_CHIP_PATHS];
  return path && `${path}?marketId=${marketId}`;
}

/** 할 일 — 공구 · 계약 · 상품에서 생기는 일과 기한은 서버가 아직 내리지 않는다(AF-30 · 33) */
export function brandTasks(detail: AdminBrandDetail): MemberTasks {
  const { marketId, rail, settlementInfo } = detail;
  const pick = (labels: Record<string, string>): Array<MemberTask> =>
    Object.keys(labels).flatMap((key) =>
      rail.pendingChips
        .filter((chip) => chip.key === key)
        .map((chip) => ({
          key,
          label: labels[key],
          to: chipPath(chip, marketId),
          count: chip.count,
        }))
    );

  return {
    operator: [
      ...(rail.withdrawalReview
        ? [
            {
              key: "WITHDRAWAL",
              label: "탈퇴 승인",
              dueAt: rail.withdrawalReview.dueAt,
              count: 1,
            },
          ]
        : []),
      ...settlementInfo.pendingChangeRequests.map((request) => ({
        key: `CHANGE_${request.requestId}`,
        label: request.typeLabel,
        to: `${CHANGE_REQUEST_PATH}/${request.requestId}`,
        count: 1,
      })),
      ...pick(OPERATOR_CHIPS),
    ],
    counterpart: pick(BRAND_CHIPS),
  };
}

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
      label: "진행 중 공구",
      count: counts?.activeGroupBuys ?? 0,
    },
    {
      short: "계약",
      label: "체결 전 계약",
      count: counts?.contractsBeforeConclusion ?? 0,
    },
    {
      short: "주문",
      label: "미종결 주문",
      count: counts?.unclosedOrders ?? 0,
    },
    {
      short: "정산",
      label: "진행 중 정산",
      count: counts?.unsettled ?? 0,
    },
  ];
}

const HISTORY_LABELS: Record<string, string> = {
  SUSPENDED: "계정 이용 정지",
  WITHDRAWAL_REQUESTED: "탈퇴 신청",
  WITHDRAWAL_APPROVED: "탈퇴 승인",
  WITHDRAWAL_REJECTED: "탈퇴 반려",
};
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
        : (HISTORY_LABELS[item.type] ?? item.label),
    at: item.occurredAt,
    actor:
      item.actorType === "BRAND"
        ? "브랜드"
        : item.actorType === "SYSTEM"
          ? "시스템"
          : item.actorName,
  };
}
