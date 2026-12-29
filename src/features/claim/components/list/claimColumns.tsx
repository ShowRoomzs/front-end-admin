import { DueText } from "@/common/components/Panel/DueText";
import type { PanelColumn } from "@/common/components/Panel/PanelTable";
import { TEXT_OVER, TEXT_QUIET } from "@/common/components/Panel/panelStyle";
import type { ClaimTask } from "@/features/claim/hooks/useClaimTasks";
import type { ClaimListItem, ClaimListState } from "@/features/claim/types";
import { collectDueAt } from "@/features/claim/utils/due";
import type { ExceptionItem } from "@/features/order/exceptionTypes";
import {
  formatMonthDay,
  formatShortDateTime,
  formatWon,
} from "@/features/order/utils/format";

type ClaimColumn = PanelColumn<ClaimListItem>;

const number: ClaimColumn = {
  key: "number",
  header: "접수번호",
  width: 104,
  render: ({ claim }) => <b className="font-semibold">{claim.claimNumber}</b>,
};
const type: ClaimColumn = {
  key: "type",
  header: "유형",
  width: 56,
  render: ({ claim }) => claim.typeLabel,
};
const consumer: ClaimColumn = {
  key: "consumer",
  header: "소비자",
  width: 80,
  render: ({ claim }) => claim.consumerName,
};
const brand: ClaimColumn = {
  key: "brand",
  header: "브랜드",
  width: 120,
  render: ({ brandName }) => brandName ?? "—",
};
const product: ClaimColumn = {
  key: "product",
  header: "상품",
  render: ({ claim }) => (
    <span title={claim.productLabel}>{claim.productLabel}</span>
  ),
};
const reason: ClaimColumn = {
  key: "reason",
  header: "사유",
  width: 150,
  render: ({ claim }) => claim.reasonLabel,
};
const requestedAt: ClaimColumn = {
  key: "requestedAt",
  header: "신청 일시",
  width: 104,
  render: ({ claim }) => formatShortDateTime(claim.requestedAt),
};

const invoiceText = (carrier: string | null, trackingNumber: string | null) =>
  [carrier, trackingNumber].filter(Boolean).join(" ");

/** 검수 기한이 지나면 — 자동 알림이 끝나면 운영자가 환불할 수 있다 */
function inspectNext(issue: ExceptionItem | undefined) {
  if (!issue) return "브랜드에 자동 알림";
  const { noticeCount, nextNoticeAt, actOnBehalfAvailable } = issue;
  if (actOnBehalfAvailable) return "운영자 환불 가능";
  return [
    `자동 알림 ${noticeCount ?? 0}회`,
    nextNoticeAt && `다음 ${formatShortDateTime(nextNoticeAt)}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

function checkText({ claim, disputeOpen }: ClaimListItem) {
  return [
    disputeOpen && "소비자 이의",
    !disputeOpen && claim.dispute?.deadlinePaused && "같은 상자의 이의로 멈춤",
    claim.stage === "INSPECTION" && claim.overdue && "검수 기한 지남",
    claim.openedByOperator && "운영자가 접수",
    claim.collection &&
      claim.collection.size > 1 &&
      `${claim.collection.size}건이 한 상자`,
  ]
    .filter(Boolean)
    .join(" · ");
}

const check: ClaimColumn = {
  key: "check",
  header: "확인할 것",
  width: 190,
  render: (item) => {
    const text = checkText(item);
    return <span title={text}>{text}</span>;
  },
};

/** 칸마다 다른 열(시안 A2 ~ A2-g) */
export function claimColumns(
  state: ClaimListState,
  issues: Map<number, ExceptionItem> | undefined
): Array<ClaimColumn> {
  const base = [number, type, consumer, brand, product];
  const all = [
    ...base,
    reason,
    requestedAt,
    {
      key: "now",
      header: "지금",
      width: 100,
      render: ({ claim }: ClaimListItem) =>
        claim.outcome?.label ?? claim.statusLabel,
    },
    check,
  ];
  if (state.keyword) return all;

  switch (state.tab) {
    case "COLLECT_WAIT":
      return [
        ...base,
        reason,
        requestedAt,
        {
          key: "due",
          header: "회수 송장 기한",
          width: 120,
          render: ({ claim }) => (
            <DueText dueAt={collectDueAt(claim.requestedAt)} />
          ),
        },
      ];
    case "COLLECTING":
      return [
        ...base,
        reason,
        {
          key: "invoice",
          header: "회수 송장",
          width: 190,
          render: ({ claim }) =>
            invoiceText(
              claim.collection?.carrierLabel ?? null,
              claim.collection?.trackingNumber ?? null
            ) || "—",
        },
        {
          key: "last",
          header: "마지막 기록",
          width: 190,
          render: ({ claim }) => {
            const { lastTrackingAt = null, lastTrackingLabel = null } =
              claim.collection ?? {};
            if (lastTrackingAt) {
              return [formatShortDateTime(lastTrackingAt), lastTrackingLabel]
                .filter(Boolean)
                .join(" · ");
            }
            const issue = issues?.get(claim.claimId);
            return issue ? (
              <span
                className={TEXT_OVER}
                title={issue.handlerLabel ?? undefined}
              >
                기록 없음 · {issue.elapsedLabel}
              </span>
            ) : (
              <span className={TEXT_QUIET}>아직 없음</span>
            );
          },
        },
      ];
    case "INSPECTION":
      return [
        ...base,
        {
          key: "arrivedAt",
          header: "돌려받은 때",
          width: 110,
          render: ({ claim }) => {
            const at = claim.collection?.arrivedAt ?? claim.receivedAt;
            return at ? formatShortDateTime(at) : "—";
          },
        },
        {
          key: "due",
          header: "검수 기한",
          width: 120,
          render: ({ claim }) =>
            claim.inspectDueAt ? (
              <DueText dueAt={claim.inspectDueAt} unit="business" />
            ) : (
              <span className={TEXT_QUIET}>입고 확인 전</span>
            ),
        },
        {
          key: "next",
          header: "기한이 지나면",
          width: 210,
          render: ({ claim }) => inspectNext(issues?.get(claim.claimId)),
        },
      ];
    case "RESHIP":
      return [
        ...base,
        {
          key: "reship",
          header: "보내는 사유",
          width: 130,
          render: ({ claim }) => claim.reshipReasonLabel ?? "—",
        },
        {
          key: "due",
          header: "재발송 기한",
          width: 120,
          // 서버는 기한이 지난 건만 기한을 준다(AH-28)
          render: ({ claim }) => (
            <DueText
              dueAt={issues?.get(claim.claimId)?.dueAt}
              unit="business"
            />
          ),
        },
        {
          key: "invoice",
          header: "송장",
          width: 190,
          render: ({ claim }) =>
            invoiceText(claim.reshipCarrierLabel, claim.reshipTrackingNumber) ||
            "아직 등록되지 않음",
        },
      ];
    case "REJECT_HOLD":
      return [
        ...base,
        {
          key: "reject",
          header: "반려 사유",
          width: 130,
          render: ({ claim }) => claim.rejectReasonLabel ?? "—",
        },
        {
          key: "rejectedAt",
          header: "반려 일시",
          width: 104,
          render: ({ claim }) =>
            claim.rejectedAt ? formatShortDateTime(claim.rejectedAt) : "—",
        },
        {
          key: "fee",
          header: "재발송비",
          width: 150,
          render: ({ claim }) =>
            claim.reshipFee
              ? `${formatWon(claim.reshipFee.amount)} · ${claim.reshipFee.statusLabel}`
              : "없음",
        },
        check,
      ];
    case "DONE":
      return [
        ...base,
        {
          key: "outcome",
          header: "결과",
          width: 100,
          render: ({ claim }) => claim.outcome?.label ?? claim.statusLabel,
        },
        {
          key: "amount",
          header: "환불 금액",
          width: 100,
          align: "right",
          render: ({ claim }) =>
            claim.amount === null ? "" : formatWon(claim.amount),
        },
        {
          key: "completedAt",
          header: "완료일",
          width: 90,
          render: ({ claim }) =>
            claim.completedAt ? formatMonthDay(claim.completedAt) : "",
        },
      ];
    default:
      return all;
  }
}

/** 처리할 일 — 마지막 메모 열은 서버에 메모가 생기면 붙인다(AH-27) */
export const CLAIM_TASK_COLUMNS: Array<PanelColumn<ClaimTask>> = [
  {
    key: "task",
    header: "할 일",
    width: 160,
    render: ({ kind, item }) => (
      <b className="font-semibold">
        {kind === "DISPUTE"
          ? "반려 이의"
          : `${item.claim.typeLabel} 검수 무응답`}
      </b>
    ),
  },
  {
    key: "number",
    header: "접수번호",
    width: 120,
    render: ({ item }) => item.claim.claimNumber,
  },
  {
    key: "consumer",
    header: "소비자",
    width: 100,
    render: ({ item }) => item.claim.consumerName,
  },
  {
    key: "brand",
    header: "브랜드",
    width: 150,
    render: ({ item }) => item.brandName ?? "—",
  },
  {
    key: "product",
    header: "상품",
    render: ({ item }) => item.claim.productLabel,
  },
  {
    key: "due",
    header: "기한",
    width: 130,
    render: ({ dueAt }) => <DueText dueAt={dueAt} unit="business" />,
  },
];
