import { DueText } from "@/common/components/Panel/DueText";
import type { PanelColumn } from "@/common/components/Panel/PanelTable";
import { TEXT_QUIET } from "@/common/components/Panel/panelStyle";
import {
  CLAIM_OUTCOME_LABEL,
  INSPECT_NEXT_LABEL,
  RESHIP_REASON_LABEL,
} from "@/features/claim/constants/params";
import type {
  ClaimListItem,
  ClaimListState,
  ClaimTask,
  SellerClaimListItem,
} from "@/features/claim/types";
import {
  formatInvoice,
  formatMonthDay,
  formatShortDateTime,
  formatWon,
} from "@/features/order/utils/format";
import { LastMemo } from "@/features/recordMemo/components/LastMemo";

type ClaimColumn = PanelColumn<ClaimListItem>;

const number: ClaimColumn = {
  key: "number",
  header: "접수번호",
  width: 100,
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
  width: 104,
  narrowWidth: 92,
  render: ({ brandName }) => brandName ?? "—",
};
const product: ClaimColumn = {
  key: "product",
  header: "상품",
  width: 160,
  narrowWidth: 130,
  render: ({ claim }) => (
    <span title={claim.productLabel}>{claim.productLabel}</span>
  ),
};
const reason: ClaimColumn = {
  key: "reason",
  header: "사유",
  width: 130,
  render: ({ claim }) => claim.reasonLabel,
};
const requestedAt: ClaimColumn = {
  key: "requestedAt",
  header: "신청 일시",
  width: 104,
  render: ({ claim }) => formatShortDateTime(claim.requestedAt),
};

const invoiceText = (carrier: string | null, trackingNumber: string | null) =>
  [carrier, trackingNumber && formatInvoice(trackingNumber)]
    .filter(Boolean)
    .join(" ");

/** 결과 이름 — 이의를 받아들여 끝난 건은 서버 이름에 그 말이 들어 있다 */
const outcomeText = ({ outcome }: SellerClaimListItem) =>
  outcome && (CLAIM_OUTCOME_LABEL[outcome.code] ?? outcome.label);

/** 받침이 있는 숫자로 끝나면 「과」 */
const withParticle = (claimNumber: string) =>
  `${claimNumber}${/[013678]$/.test(claimNumber) ? "과" : "와"}`;

/** 둘이 한 상자면 상대 번호까지 — 상대가 이 쪽에 없고 자기가 대표면 건수만 안다 */
function sameBoxText(
  { claimNumber, collection }: SellerClaimListItem,
  rows: ReadonlyArray<ClaimListItem>
) {
  if (!collection || collection.size < 2) return null;
  const other =
    collection.leadClaimNumber !== claimNumber
      ? collection.leadClaimNumber
      : rows.find(
          ({ claim }) =>
            claim.collection?.collectionId === collection.collectionId &&
            claim.claimNumber !== claimNumber
        )?.claim.claimNumber;
  return collection.size === 2 && other
    ? `${withParticle(other)} 한 상자`
    : `${collection.size}건이 한 상자`;
}

function checkText(
  { claim, disputeOpen }: ClaimListItem,
  rows: ReadonlyArray<ClaimListItem>
) {
  return [
    disputeOpen && "소비자 이의",
    !disputeOpen && claim.dispute?.deadlinePaused && "같은 상자의 이의로 멈춤",
    claim.openedByOperator && "운영자가 접수",
    sameBoxText(claim, rows),
  ]
    .filter(Boolean)
    .join(" · ");
}

/** `disputeDues` — 이의에 답할 기한. 목록에는 없어 처리할 일에서 가져온다 */
const checkColumn = (
  disputeDues: ReadonlyMap<number, string>,
  rows: ReadonlyArray<ClaimListItem>
): ClaimColumn => ({
  key: "check",
  header: "확인할 것",
  render: (item) => {
    const text = checkText(item, rows);
    const { claim, stageDueAt } = item;
    return (
      <span title={text}>
        {claim.stage === "INSPECTION" && claim.overdue && (
          <>
            기한{" "}
            <DueText dueAt={stageDueAt ?? claim.inspectDueAt} unit="business" />
            {text && " · "}
          </>
        )}
        {text}
        {item.disputeOpen && disputeDues.has(claim.claimId) && (
          <>
            {" · "}
            <DueText dueAt={disputeDues.get(claim.claimId)} unit="business" />
          </>
        )}
        {claim.stage === "REJECT_HOLD" && stageDueAt && (
          <>
            {text && " · "}
            {claim.reshipFee?.status === "PENDING" ? "결제 " : "보관 "}
            <DueText dueAt={stageDueAt} />
          </>
        )}
      </span>
    );
  },
});

/** 칸마다 다른 열(시안 A2 ~ A2-g) */
export function claimColumns(
  state: ClaimListState,
  disputeDues: ReadonlyMap<number, string>,
  /** 지금 쪽의 줄들 — 같은 상자의 상대를 찾는다 */
  rows: ReadonlyArray<ClaimListItem>
): Array<ClaimColumn> {
  const check = checkColumn(disputeDues, rows);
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
        outcomeText(claim) ??
        (claim.stage === "INSPECTION" && claim.overdue
          ? "검수 기한 지남"
          : claim.statusLabel),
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
          render: ({ stageDueAt }) => <DueText dueAt={stageDueAt} />,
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
          render: ({ claim }) => {
            const { lastTrackingAt = null, lastTrackingLabel = null } =
              claim.collection ?? {};
            if (lastTrackingAt) {
              return [formatShortDateTime(lastTrackingAt), lastTrackingLabel]
                .filter(Boolean)
                .join(" · ");
            }
            return <span className={TEXT_QUIET}>아직 없음</span>;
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
          render: ({ stageDueAt }) =>
            stageDueAt ? <DueText dueAt={stageDueAt} unit="business" /> : "—",
        },
        {
          key: "next",
          header: "기한이 지나면",
          render: ({ claim }) => INSPECT_NEXT_LABEL[claim.type],
        },
      ];
    case "RESHIP":
      return [
        ...base,
        {
          key: "reship",
          header: "보내는 사유",
          width: 130,
          render: ({ claim }) =>
            claim.reshipReason ? RESHIP_REASON_LABEL[claim.reshipReason] : "—",
        },
        {
          key: "due",
          header: "재발송 기한",
          width: 120,
          render: ({ stageDueAt }) =>
            stageDueAt ? <DueText dueAt={stageDueAt} unit="business" /> : "—",
        },
        {
          key: "invoice",
          header: "송장",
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
          narrowWidth: 110,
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
              ? claim.reshipFee.status === "PENDING"
                ? `${formatWon(claim.reshipFee.amount)} 결제 전`
                : `${formatWon(claim.reshipFee.amount)} · ${claim.reshipFee.statusLabel}`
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
          render: ({ claim }) => outcomeText(claim) ?? claim.statusLabel,
        },
        {
          key: "amount",
          header: "환불 금액",
          width: 108,
          align: "right",
          render: ({ claim }) =>
            claim.amount === null ? "" : formatWon(claim.amount),
        },
        {
          key: "completedAt",
          header: "완료일",
          render: ({ claim }) =>
            claim.completedAt ? formatMonthDay(claim.completedAt) : "",
        },
      ];
    default:
      return all;
  }
}

export const CLAIM_TASK_COLUMNS: Array<PanelColumn<ClaimTask>> = [
  {
    key: "task",
    header: "할 일",
    width: 146,
    render: (task) => <b className="font-semibold">{task.kindLabel}</b>,
  },
  {
    key: "number",
    header: "접수번호",
    width: 110,
    render: (task) => task.claimNumber,
  },
  {
    key: "consumer",
    header: "소비자",
    width: 84,
    render: (task) => task.consumerName,
  },
  {
    key: "brand",
    header: "브랜드",
    width: 120,
    render: (task) => task.brandName,
  },
  {
    key: "product",
    header: "상품",
    width: 220,
    render: (task) => (
      <span title={task.productLabel}>{task.productLabel}</span>
    ),
  },
  {
    key: "due",
    header: "기한",
    width: 110,
    render: (task) => <DueText dueAt={task.dueAt} unit="business" />,
  },
  {
    key: "memo",
    header: "마지막 메모",
    render: (task) => <LastMemo memo={task.lastMemo} />,
  },
];
