import type { SettlementView } from "@/features/settlement/constants/params";
import { STATUS_TEXT } from "@/features/settlement/constants/params";
import type {
  CashReceiptOverdueItem,
  ClawbackListItem,
  ClawbackRowStatus,
  EvidenceListItem,
  SettlementDetail,
  SettlementListItem,
} from "@/features/settlement/types";
import { kst, md, won } from "@/features/settlement/utils/format";
import { isInvoiceOpen } from "@/features/settlement/utils/view";
import {
  getBusinessDueDate,
  todayInKst,
  toKstDate,
  type DueUnit,
} from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";

/** 목록 한 화면이 쓰는 값 — 서버 탭 다섯 개를 차례로 받아 모은다 */
export interface SettlementBoard {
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

/** 서버 배지의 넷(지급 실패 · 세금계산서 확인 · 세금계산서 등록 · 반환 청구)과 현금영수증 요청 */
export type TodoKind =
  | "RESEND"
  | "VERIFY"
  | "FEE"
  | "CREDIT"
  | "CLAIM"
  | "RECEIPT";

export const TODO_TEXT: Record<TodoKind, string> = {
  RESEND: "다시 보내기",
  VERIFY: "세금계산서 확인",
  FEE: "수수료 세금계산서 등록",
  CREDIT: "수정세금계산서 등록",
  CLAIM: "반환 청구",
  RECEIPT: "현금영수증 요청",
};

/** 다시 보내기 · 세금계산서 확인 · 반환 청구는 생긴 날부터 3영업일 안에 한다(07a) */
const HANDLING_BUSINESS_DAYS = 3;

export interface SettlementTodo {
  /** 상세 주소 `?todo=`에도 쓴다 */
  key: string;
  kind: TodoKind;
  settlementId: number;
  settlementNumber: string;
  groupBuyTitle: string | null;
  brandName: string | null;
  showroomName: string | null;
  dueAt: string | null;
  dueUnit: DueUnit;
  /** 목록 응답에 금액이 있는 일(반환 청구 · 현금영수증)만 — 나머지는 상세에서 읽는다 */
  amount: number | null;
}

export const resendKey = (settlementId: number) => `resend-${settlementId}`;
export const documentKey = (documentId: number) => `doc-${documentId}`;
export const claimKey = (clawbackNumber: string) => `claim-${clawbackNumber}`;

function evidenceKind(row: EvidenceListItem): TodoKind | null {
  if (row.type === "CREATOR_TAX_INVOICE" && row.status === "SUBMITTED")
    return "VERIFY";
  if (row.status !== "PENDING_ISSUE") return null;
  if (row.type === "BRAND_TAX_INVOICE") return "FEE";
  if (row.type === "BRAND_TAX_INVOICE_CREDIT") return "CREDIT";
  return null;
}

export function isClaimable(row: ClawbackListItem): boolean {
  return row.brandStatus === "UNRECOVERABLE";
}

const dueDay = (dueAt: string | null) =>
  dueAt ? toKstDate(parseServerDateTime(dueAt)).valueOf() : Infinity;

const byDue = (a: SettlementTodo, b: SettlementTodo) => {
  const [left, right] = [dueDay(a.dueAt), dueDay(b.dueAt)];
  return left === right ? 0 : left - right;
};

/**
 * 지급 실패 → 기한 이른 순(지난 것이 먼저) → 기한을 모르는 일.
 * 실패한 뒤 계좌가 바뀐 날 · 환불한 뒤 탈퇴한 날은 목록 응답에 없어, 실패한 날 · 환불한 날부터 센다.
 */
export function buildTodos(
  board: SettlementBoard,
  holidays: ReadonlySet<string> | null
): Array<SettlementTodo> {
  const handlingDue = (at: string | null) =>
    at
      ? getBusinessDueDate(at, HANDLING_BUSINESS_DAYS, holidays).format(
          "YYYY-MM-DD"
        )
      : null;
  const byId = new Map(board.settlements.map((row) => [row.settlementId, row]));
  const namesOf = (settlementId: number) => {
    const row = byId.get(settlementId);
    return {
      groupBuyTitle: row?.groupBuyTitle ?? null,
      brandName: row?.brandName ?? null,
      showroomName: row?.showroomName ?? null,
    };
  };

  const failed = board.settlements
    .filter((row) => row.status === "PAYOUT_FAILED")
    .sort((a, b) => (a.scheduleAt ?? "").localeCompare(b.scheduleAt ?? ""))
    .map(
      (row): SettlementTodo => ({
        key: resendKey(row.settlementId),
        kind: "RESEND",
        settlementId: row.settlementId,
        settlementNumber: row.settlementNumber,
        ...namesOf(row.settlementId),
        dueAt: handlingDue(row.scheduleAt),
        dueUnit: "business",
        amount: null,
      })
    );

  const documents = board.evidence.flatMap((row): Array<SettlementTodo> => {
    const kind = evidenceKind(row);
    if (!kind) return [];
    const names = namesOf(row.settlementId);
    const isCreatorRow = kind === "VERIFY";
    return [
      {
        key: documentKey(row.documentId),
        kind,
        settlementId: row.settlementId,
        settlementNumber: row.settlementNumber,
        groupBuyTitle: row.groupBuyTitle,
        brandName:
          names.brandName ?? (isCreatorRow ? null : row.counterpartyName),
        showroomName:
          names.showroomName ?? (isCreatorRow ? row.counterpartyName : null),
        dueAt: isCreatorRow ? handlingDue(row.inputAt) : row.dueAt,
        dueUnit: isCreatorRow ? "business" : "day",
        amount: null,
      },
    ];
  });

  const claims = board.clawbacks.filter(isClaimable).map(
    (row): SettlementTodo => ({
      key: claimKey(row.clawbackNumber),
      kind: "CLAIM",
      settlementId: row.originSettlementId,
      settlementNumber: row.originSettlementNumber ?? "—",
      groupBuyTitle: namesOf(row.originSettlementId).groupBuyTitle,
      brandName: row.brandName,
      showroomName: row.showroomName,
      dueAt: handlingDue(row.createdAt),
      dueUnit: "business",
      amount: row.brandAmount,
    })
  );

  const receipts = board.overdueReceipts.map(
    (row): SettlementTodo => ({
      key: documentKey(row.documentId),
      kind: "RECEIPT",
      settlementId: row.settlementId,
      settlementNumber: row.settlementNumber,
      groupBuyTitle: row.groupBuyTitle,
      brandName: row.brandName,
      showroomName: row.showroomName,
      dueAt: row.submitDueDate,
      dueUnit: "day",
      amount: row.amount,
    })
  );

  return [...failed, ...[...documents, ...claims, ...receipts].sort(byDue)];
}

/** 처리할 일의 금액 · 다시 보낸 횟수는 목록 응답에 없어 상세에서 읽는다 */
export function todoAmount(
  todo: SettlementTodo,
  detail: SettlementDetail | undefined
): number | null {
  if (todo.amount !== null) return todo.amount;
  if (!detail) return null;
  if (todo.kind === "RESEND") return detail.rail.failedPayout?.amount ?? null;
  const doc = detail.taxDocuments.find(
    (item) => documentKey(item.documentId) === todo.key
  );
  if (!doc) return null;
  return todo.kind === "CREDIT" ? -Math.abs(doc.totalAmount) : doc.totalAmount;
}

/** 3번 모두 실패하면 더 보낼 수 없다 — 결제대행사에 직접 요청하고 「지급 완료 처리」 */
export function isRetryOver(detail: SettlementDetail | undefined): boolean {
  const failed = detail?.rail.failedPayout;
  return !!failed && failed.attempt >= failed.retryLimit;
}

export function todoText(
  todo: SettlementTodo,
  detail: SettlementDetail | undefined
): string {
  return todo.kind === "RESEND" && isRetryOver(detail)
    ? "지급 완료 처리"
    : TODO_TEXT[todo.kind];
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
  PENDING: "차감 대기",
  APPLIED: "차감 완료",
};

/** 확인 기간의 환불(금액 다시 계산)은 돌려받을 돈이 아니라서 뺀다 */
export function buildRefunds(board: SettlementBoard): Array<ClawbackListItem> {
  const order: Array<ClawbackRowStatus> = [
    "UNRECOVERABLE",
    "PENDING",
    "APPLIED",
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
  if (row.brandStatus === "UNRECOVERABLE") return "운영자가 브랜드에게 청구";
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
