import type { SettlementView } from "@/features/settlement/constants/params";
import { STATUS_TEXT } from "@/features/settlement/constants/params";
import type {
  CashReceiptOverdueItem,
  ClawbackListItem,
  ClawbackRowStatus,
  EvidenceListItem,
  SettlementDetail,
  SettlementListItem,
  SettlementTodo,
  SettlementTodoKind,
} from "@/features/settlement/types";
import { kst, md, won } from "@/features/settlement/utils/format";
import { isInvoiceOpen } from "@/features/settlement/utils/view";
import { todayInKst, type DueUnit } from "@/common/utils/dueText";

/** 목록 한 화면이 쓰는 값 — 차례로 받아 모은다 */
export interface SettlementBoard {
  todos: Array<SettlementTodo>;
  settlements: Array<SettlementListItem>;
  evidence: Array<EvidenceListItem>;
  clawbacks: Array<ClawbackListItem>;
  overdueReceipts: Array<CashReceiptOverdueItem>;
  /** 지급 실패로 못 보낸 금액의 합 */
  undeliveredAmount: number;
  /** 정산이 너무 많아 최근 것까지만 받았다 */
  isTruncated: boolean;
}

// ── 처리할 일 ────────────────────────────────────────

export const todoKeyOf = {
  payout: (payoutId: number | null) => `resend-${payoutId}`,
  document: (documentId: number | null) => `doc-${documentId}`,
  clawback: (clawbackNumber: string | null) => `claim-${clawbackNumber}`,
};

/** 상세 주소 `?todo=`에 쓰는 이름 */
export function todoKey(todo: SettlementTodo): string {
  if (todo.payoutId !== null) return todoKeyOf.payout(todo.payoutId);
  if (todo.documentId !== null) return todoKeyOf.document(todo.documentId);
  return todoKeyOf.clawback(todo.clawbackNumber);
}

const CALENDAR_TODOS: ReadonlyArray<SettlementTodoKind> = [
  "CASH_RECEIPT_REQUEST",
  "CLAWBACK_DEPOSIT",
  "FEE_INVOICE_ISSUE",
  "CREDIT_INVOICE_ISSUE",
];

/** 서류 발행 · 제출은 달력 날짜, 운영자가 처리하는 일은 영업일로 센다 */
export function todoDueUnit(kind: SettlementTodoKind): DueUnit {
  return CALENDAR_TODOS.includes(kind) ? "day" : "business";
}

/** 청구 전이거나 입금을 기다리는 중 — 운영자가 처리한다 */
export function isClaimable(row: ClawbackListItem): boolean {
  return row.brandStatus === "UNRECOVERABLE" || row.brandStatus === "CLAIMED";
}

/** 3번 모두 실패하면 더 보낼 수 없다 — 결제대행사에 직접 요청하고 「지급 완료 처리」 */
export function isRetryOver(detail: SettlementDetail | undefined): boolean {
  const failed = detail?.rail.failedPayout;
  return !!failed && failed.attempt >= failed.retryLimit;
}

// ── 지급할 정산 ──────────────────────────────────────

export interface PayableRow {
  row: SettlementListItem;
  /** 「지금」 */
  text: string;
  /** 「다음에 일어날 일」 */
  next: string;
  groupKey: string;
  groupTitle: string;
}

const UNDECIDED = "z-undecided";
const BEFORE_CONFIRM = "y-before";

/**
 * 지급일이 정해진 것부터 날짜로 묶는다. 확정 전 정산의 지급일은 서버 목록에 없어 「확정 전」으로,
 * 세금계산서를 기다리거나 지급에 실패한 것은 「지급일 미정」으로 모은다.
 */
export function buildPayables(board: SettlementBoard): Array<PayableRow> {
  const today = todayInKst().format("YYYY-MM-DD");
  const invoiceOf = new Map(
    board.evidence
      .filter(
        (row) => row.type === "CREATOR_TAX_INVOICE" && isInvoiceOpen(row.status)
      )
      .map((row) => [row.settlementId, row.status])
  );

  const rows = board.settlements
    .filter((row) => row.status !== "PAID")
    .map((row): PayableRow => {
      const text = STATUS_TEXT[row.status];
      const due = row.scheduleAt ? md(row.scheduleAt) : null;
      if (row.status === "REVIEWING") {
        return {
          row,
          text,
          next: due
            ? `${due}까지 조정 요청이 없으면 확정`
            : "조정 요청이 없으면 확정",
          groupKey: BEFORE_CONFIRM,
          groupTitle: "확정 전",
        };
      }
      if (row.status === "ADJUSTING") {
        return {
          row,
          text,
          next: `${due ? `${due}까지 ` : ""}합의가 없으면 원래 금액으로 확정`,
          groupKey: BEFORE_CONFIRM,
          groupTitle: "확정 전",
        };
      }
      if (row.status === "PAYOUT_FAILED") {
        return {
          row,
          text,
          next: "운영자가 다시 보내야 지급",
          groupKey: UNDECIDED,
          groupTitle: "지급일 미정",
        };
      }
      const dueDate = row.scheduleAt
        ? kst(row.scheduleAt).format("YYYY-MM-DD")
        : null;
      const invoice = invoiceOf.get(row.settlementId);
      const invoiceText =
        invoice === "SUBMITTED"
          ? "세금계산서 확인 전"
          : invoice === "REJECTED"
            ? "세금계산서 다시 받는 중"
            : invoice && "세금계산서 제출 전";
      // 예정일이 지났는데 남아 있으면 브랜드는 지급했고 인플루언서만 세금계산서를 기다린다
      if (invoiceText && (!dueDate || dueDate < today)) {
        return {
          row,
          text: invoiceText,
          next: "세금계산서를 승인하면 인플루언서에게 지급",
          groupKey: UNDECIDED,
          groupTitle: "지급일 미정",
        };
      }
      return {
        row,
        text: invoiceText || text,
        next: invoiceText
          ? `${due}에 브랜드 지급 · 인플루언서는 승인 뒤`
          : due
            ? `${due}에 자동으로 지급`
            : "—",
        groupKey: dueDate ?? UNDECIDED,
        groupTitle: due ?? "지급일 미정",
      };
    });

  return rows.sort(
    (a, b) =>
      a.groupKey.localeCompare(b.groupKey) ||
      (a.row.scheduleAt ?? "").localeCompare(b.row.scheduleAt ?? "")
  );
}

/** 묶음 머리 오른쪽 — 「보낼 금액 5,803,360원」 */
export function payableGroupSum(
  group: Array<PayableRow>,
  /** 지급 실패로 못 보낸 금액. 브랜드로 좁혀 알 수 없으면 `null` */
  undeliveredAmount: number | null
): { label: string; amount: string } | null {
  if (group[0].groupKey !== UNDECIDED) {
    return {
      label: "보낼 금액",
      amount: won(
        group.reduce(
          (sum, { row }) =>
            sum + row.brandPayoutAmount + row.creatorPayoutAmount,
          0
        )
      ),
    };
  }
  const hasFailed = group.some(({ row }) => row.status === "PAYOUT_FAILED");
  if (hasFailed && undeliveredAmount === null) return null;
  const waiting = group
    .filter(({ row }) => row.status !== "PAYOUT_FAILED")
    .reduce((sum, { row }) => sum + row.creatorPayoutAmount, 0);
  return {
    label: "못 보낸 금액",
    amount: won(waiting + (hasFailed ? (undeliveredAmount ?? 0) : 0)),
  };
}

// ── 지급 뒤 환불 ─────────────────────────────────────

export const CLAWBACK_TEXT: Record<
  Exclude<ClawbackRowStatus, "RECALCULATED">,
  string
> = {
  UNRECOVERABLE: "청구 전",
  CLAIMED: "입금 대기",
  PENDING: "차감 대기",
  APPLIED: "차감 완료",
  RECOVERED: "입금 완료",
};

/** 확인 기간의 환불(금액 다시 계산)은 돌려받을 돈이 아니라서 뺀다 */
export function buildRefunds(board: SettlementBoard): Array<ClawbackListItem> {
  const order: Array<ClawbackRowStatus> = [
    "UNRECOVERABLE",
    "CLAIMED",
    "PENDING",
    "APPLIED",
    "RECOVERED",
  ];
  return board.clawbacks
    .filter((row) => row.brandStatus && order.includes(row.brandStatus))
    .sort(
      (a, b) =>
        order.indexOf(a.brandStatus!) - order.indexOf(b.brandStatus!) ||
        b.createdAt.localeCompare(a.createdAt)
    );
}

export function clawbackText(row: ClawbackListItem): string {
  return row.brandStatus && row.brandStatus !== "RECALCULATED"
    ? CLAWBACK_TEXT[row.brandStatus]
    : "—";
}

export function clawbackNext(row: ClawbackListItem): string {
  if (row.brandStatus === "UNRECOVERABLE")
    return "브랜드가 탈퇴해 운영자가 청구";
  if (row.brandStatus === "CLAIMED") return "입금되면 완료 처리";
  if (row.brandStatus === "RECOVERED") return "";
  if (row.brandStatus === "APPLIED")
    return row.appliedSettlementNumber
      ? `${row.appliedSettlementNumber}에서 뺌`
      : "다음 정산에서 뺌";
  return `${row.brandName ?? "브랜드"}의 다음 정산에서 뺌`;
}

// ── 지급 내역 ────────────────────────────────────────

export function buildPaid(board: SettlementBoard): Array<SettlementListItem> {
  return board.settlements
    .filter((row) => row.status === "PAID")
    .sort((a, b) => (b.scheduleAt ?? "").localeCompare(a.scheduleAt ?? ""));
}

/** 지급한 달 `YYYY-MM` */
export function paidMonth(row: SettlementListItem): string {
  return row.scheduleAt ? kst(row.scheduleAt).format("YYYY-MM") : "";
}

export type SettlementCounts = Record<SettlementView, number>;
