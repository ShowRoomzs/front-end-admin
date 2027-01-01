import type { SettlementView } from "@/features/settlement/constants/params";
import {
  STATUS_TEXT,
  TAX_INVOICE_UNVERIFIED,
} from "@/features/settlement/constants/params";
import type {
  CashReceiptOverdueItem,
  ClawbackListItem,
  ClawbackRowStatus,
  PaidItem,
  PayoutStatus,
  SettlementDetail,
  SettlementTodo,
  SettlementTodoKind,
  SettlementUpcoming,
  UpcomingItem,
} from "@/features/settlement/types";
import { kst, md, won } from "@/features/settlement/utils/format";
import { todayInKst, type DueUnit } from "@/common/utils/dueText";

/** 목록 한 화면이 쓰는 값 — 차례로 받아 모은다 */
export interface SettlementBoard {
  todos: Array<SettlementTodo>;
  upcoming: SettlementUpcoming["groups"];
  paid: Array<PaidItem>;
  clawbacks: Array<ClawbackListItem>;
  overdueReceipts: Array<CashReceiptOverdueItem>;
  /** 지급한 정산이 너무 많아 최근 것까지만 받았다 */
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
  row: UpcomingItem;
  /** 「지금」 */
  text: string;
  /** 「다음에 일어날 일」 */
  next: string;
  isFailed: boolean;
  /** 합의 기한이 오늘 */
  isNear: boolean;
  /** 이 묶음의 날짜에 보낼 금액 */
  amount: number;
  /** 지급일 — 정해지지 않았으면 빈 글자 */
  payDate: string;
}

const SETTLED: ReadonlyArray<PayoutStatus> = ["PAID", "NOT_APPLICABLE"];

/** 매일 지급하는 시각(서버 settlement.payout-hour) */
export const PAYOUT_TIME = "10:00";

/** 지급일별 묶음(서버)을 줄로 편다 — 브랜드와 인플루언서의 지급일이 다르면 두 묶음에 나온다 */
export function buildPayables(
  board: SettlementBoard,
  /** 「3영업일」 */
  payoutDays: string
): Array<PayableRow> {
  const today = todayInKst().format("YYYY-MM-DD");
  // 제출한 세금계산서는 「처리할 일」에 확인할 것으로 나온다
  const submitted = new Set(
    board.todos
      .filter(({ kind }) => kind === "TAX_INVOICE_VERIFY")
      .map(({ settlementId }) => settlementId)
  );
  return board.upcoming.flatMap((group) =>
    group.items.map((row): PayableRow => {
      const sides = [row.brand, row.creator].filter(
        (side) =>
          !SETTLED.includes(side.status) &&
          side.amount > 0 &&
          side.payDate === group.payDate
      );
      const base = {
        row,
        text: STATUS_TEXT[row.status],
        next: "—",
        isFailed: false,
        isNear: false,
        amount: sides.reduce((sum, side) => sum + side.amount, 0),
        payDate: group.payDate ?? "",
      };
      if (row.status === "REVIEWING") {
        const due = row.reviewDueAt && kst(row.reviewDueAt);
        return {
          ...base,
          next: due
            ? `${due.format("MM.DD")}까지 조정 요청이 없으면 ${due.add(1, "day").format("MM.DD")} 확정`
            : "조정 요청이 없으면 확정",
        };
      }
      if (row.status === "ADJUSTING") {
        const due = row.agreementDueAt && kst(row.agreementDueAt);
        return {
          ...base,
          next: `${due ? `${due.format("MM.DD")}까지 ` : ""}합의가 없으면 원래 금액으로 확정`,
          isNear: !!due && due.format("YYYY-MM-DD") === today,
        };
      }
      if (sides.some(({ status }) => status === "FAILED")) {
        return {
          ...base,
          text: "지급 실패",
          next: "운영자가 다시 보내야 지급",
          isFailed: true,
        };
      }
      const blocked = sides.find(({ status }) => status === "BLOCKED");
      if (blocked?.blockReason === TAX_INVOICE_UNVERIFIED) {
        return submitted.has(row.settlementId)
          ? {
              ...base,
              text: "세금계산서 확인 전",
              next: `승인하면 ${payoutDays} 뒤 지급`,
            }
          : {
              ...base,
              text: "세금계산서 제출 전",
              next: "인플루언서가 제출하면 확인",
            };
      }
      if (blocked) {
        return {
          ...base,
          text: "지급 멈춤",
          next: blocked.blockReasonLabel ?? "—",
        };
      }
      return {
        ...base,
        text: STATUS_TEXT.PAYOUT_SCHEDULED,
        next: group.payDate
          ? `${md(group.payDate)} ${PAYOUT_TIME}에 자동으로 지급`
          : "—",
      };
    })
  );
}

/** 묶음 머리 오른쪽 — 「보낼 금액 5,803,360원」 */
export function payableGroupSum(group: Array<PayableRow>) {
  return {
    label: group[0].payDate ? "보낼 금액" : "못 보낸 금액",
    amount: won(group.reduce((sum, { amount }) => sum + amount, 0)),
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

/** 지급한 달 `YYYY-MM` */
export function paidMonth(row: PaidItem): string {
  return kst(row.paidAt).format("YYYY-MM");
}

export type SettlementCounts = Record<SettlementView, number>;
