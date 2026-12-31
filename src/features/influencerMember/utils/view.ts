import type { HistoryEntry } from "@/common/components/Panel/HistorySection";
import {
  CHANGE_REQUEST_PATH,
  INFLUENCER_MEMBER_LIST_PATH,
} from "@/features/influencerMember/constants/params";
import type {
  AdminCreatorDetail,
  AdminCreatorHistoryItem,
  AdminCreatorSettlementList,
  AdminCreatorSettlementRow,
  AdminCreatorWithdrawalReview,
} from "@/features/influencerMember/types";
import type { WithdrawalCondition } from "@/features/memberShared/components/panel/MemberSections";
import type { MemberTasks } from "@/features/memberShared/components/panel/MemberTasks";
import type { MemberListStatus } from "@/features/memberShared/types";
import { won } from "@/features/memberShared/utils/format";
import {
  historyActor,
  MEMBER_HISTORY_LABELS,
} from "@/features/memberShared/utils/history";
import { settlementPath } from "@/features/memberShared/utils/related";

export const creatorName = (detail: AdminCreatorDetail) =>
  detail.basic.showroomName ?? detail.memberNo;

export function creatorStatus(detail: AdminCreatorDetail): MemberListStatus {
  if (detail.status === "WITHDRAWN") return "WITHDRAWN";
  if (detail.rail.withdrawalReview) return "WITHDRAWAL_PENDING";
  return detail.status;
}

/** 운영팀이 과세유형을 바로 바꾸는 서버인가(AF-46) — 반려가 있는 서버는 반려 사유 칸을 늘(null로라도) 준다 */
export const canChangeTaxType = ({ business }: AdminCreatorDetail) =>
  business.taxTypeRejectNote === undefined;

/** 사업자가 온보딩에서 고른 과세유형을 아직 확인하지 않았다 */
export const needsTaxTypeCheck = (detail: AdminCreatorDetail) =>
  detail.status !== "WITHDRAWN" && detail.business.taxTypeStatus === "PENDING";

/** 할 일 — 공구 · 게시물 · 계약에서 생기는 일과 기한은 서버가 아직 내리지 않는다(AF-39) */
export function creatorTasks(detail: AdminCreatorDetail): MemberTasks {
  const { rail, settlementAccount } = detail;
  const change = settlementAccount.pendingBusinessTypeChange;

  return {
    operator: [
      ...(rail.withdrawalReview
        ? [
            {
              key: "WITHDRAWAL",
              label: "탈퇴 승인",
              dueAt: rail.withdrawalReview.dueDate,
              count: 1,
            },
          ]
        : []),
      ...(change
        ? [
            {
              key: "CHANGE_REQUEST",
              label:
                change.type === "CREATOR_TAX_TYPE"
                  ? "과세유형 변경 요청"
                  : "사업자 구분 변경 요청",
              to: `${CHANGE_REQUEST_PATH}/${change.changeRequestId}`,
              count: 1,
            },
          ]
        : []),
      ...(needsTaxTypeCheck(detail)
        ? [{ key: "TAX_TYPE", label: "과세유형 확인", count: 1 }]
        : []),
    ],
    counterpart: rail.openAdjustments.map((item) => ({
      key: `ADJUSTMENT_${item.adjustmentId}`,
      label: "정산 조정 협의",
      to: settlementPath(item.settlementId),
      dueAt: item.deadlineAt,
      count: 1,
    })),
  };
}

/** 목록 요약의 할 일 — 탈퇴 승인은 바로 위 칸에서, 과세유형 확인은 상세에서 처리한다 */
export function summaryTasks(detail: AdminCreatorDetail): MemberTasks {
  const tasks = creatorTasks(detail);
  return {
    ...tasks,
    operator: tasks.operator
      .filter((task) => task.key !== "WITHDRAWAL")
      .map((task) =>
        task.to
          ? task
          : {
              ...task,
              to: `${INFLUENCER_MEMBER_LIST_PATH}/${detail.creatorId}`,
            }
      ),
  };
}

export function creatorConditions(
  review: AdminCreatorWithdrawalReview
): Array<WithdrawalCondition> {
  const counts = review.conditions;
  return [
    {
      short: "공구",
      label: "남은 공구",
      count: counts?.unfinishedGroupBuys ?? 0,
    },
    {
      short: "계약",
      label: "남은 계약",
      count: counts?.unfinishedContracts ?? 0,
    },
    { short: "정산", label: "남은 정산", count: counts?.unsettled ?? 0 },
  ];
}

/** 인플루언서 몫이 지급됐는가 — 정산 상태가 아니라 이 몫의 지급 상태로 본다 */
export const isRewardPaid = (row: AdminCreatorSettlementRow) =>
  row.creatorPayoutStatus
    ? row.creatorPayoutStatus === "PAID"
    : row.status === "PAID";

/** 아직 지급하지 않은 것 먼저(지급 예정일 순), 그 아래 최근에 지급한 것 */
export function rewardRows(
  rows: Array<AdminCreatorSettlementRow>,
  paidLimit: number
) {
  // 지급 예정일이 정해지지 않은 정산은 미지급 가운데 맨 뒤
  const dueKey = (row: AdminCreatorSettlementRow) =>
    row.payoutDueDate ?? "9999";
  const unpaid = rows
    .filter(
      (row) =>
        !isRewardPaid(row) && row.creatorPayoutStatus !== "NOT_APPLICABLE"
    )
    .sort((a, b) => dueKey(a).localeCompare(dueKey(b)));
  const paid = rows
    .filter(isRewardPaid)
    .sort((a, b) => (b.paidAt ?? "").localeCompare(a.paidAt ?? ""));
  return [...unpaid, ...paid.slice(0, paidLimit)];
}

/** 지금까지 지급한 리워드(세전). 정산을 다 받지 못했으면 틀린 합계 대신 「–」 */
export function paidRewardText(list: AdminCreatorSettlementList | undefined) {
  if (!list || list.total > list.content.length) return "–";
  return won(
    list.content
      .filter(isRewardPaid)
      .reduce((sum, row) => sum + row.rewardAmount, 0)
  );
}

/** `https://www.instagram.com/soyeon.daily/` → `@soyeon.daily` */
export function instagramHandle(url: string) {
  const id = url
    .replace(/^https?:\/\//, "")
    .replace(/^(www\.)?instagram\.com\//, "")
    .replace(/[/?#].*$/, "")
    .replace(/^@/, "");
  return `@${id}`;
}

export function creatorHistoryEntry(
  item: AdminCreatorHistoryItem,
  index: number
): HistoryEntry {
  const label =
    item.eventType === "PRIVACY_UNMASKED"
      ? "본인확인 정보 열람"
      : (MEMBER_HISTORY_LABELS[item.eventType] ?? item.label);
  return {
    key: `${item.historyId ?? item.eventType}-${item.occurredAt}-${index}`,
    // 왜 봤는지까지 남긴다
    label:
      item.eventType === "PRIVACY_UNMASKED" && item.detail
        ? `${label} · ${item.detail}`
        : label,
    at: item.occurredAt,
    actor: historyActor(item, "인플루언서"),
  };
}
