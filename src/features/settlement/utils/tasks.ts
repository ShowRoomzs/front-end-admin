import { todayInKst, toKstDate } from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";
import type {
  ClawbackListItem,
  SettlementDetail,
  TaxDocument,
} from "@/features/settlement/types";
import { isClaimable, todoKeyOf } from "@/features/settlement/utils/board";
import { cashReceiptOf } from "@/features/settlement/utils/view";

/** 이 정산에서 운영자가 할 일 — 하나가 「지금」에 열리고 나머지는 「운영자 처리」에 남는다 */
export type DetailTask = { key: string } & (
  | { kind: "RESEND" }
  | { kind: "VERIFY" | "FEE" | "CREDIT" | "RECEIPT"; document: TaxDocument }
  | { kind: "CLAIM"; clawback: ClawbackListItem }
  | { kind: "DEPOSIT"; clawback: ClawbackListItem }
);

export const TASK_TEXT: Record<DetailTask["kind"], string> = {
  RESEND: "다시 보내기",
  VERIFY: "세금계산서 확인",
  RECEIPT: "현금영수증 요청",
  CLAIM: "반환 청구",
  DEPOSIT: "입금 확인",
  CREDIT: "수정세금계산서 등록",
  FEE: "수수료 세금계산서 등록",
};

/** 현금영수증을 요청한 뒤 다시 할 일이 되기까지 */
const RECHECK_DAYS = 14;

function isJustRequested({ receiptRequestedAt }: TaxDocument) {
  return (
    receiptRequestedAt !== null &&
    todayInKst().diff(
      toKstDate(parseServerDateTime(receiptRequestedAt)),
      "day"
    ) <= RECHECK_DAYS
  );
}

export function detailTasks(
  detail: SettlementDetail,
  refunds: Array<ClawbackListItem>
): Array<DetailTask> {
  const tasks: Array<DetailTask> = [];
  if (detail.rail.failedPayout) {
    tasks.push({
      key: todoKeyOf.payout(detail.rail.failedPayout.payoutId),
      kind: "RESEND",
    });
  }
  const ofDocument = (
    kind: "VERIFY" | "FEE" | "CREDIT" | "RECEIPT",
    document: TaxDocument
  ) =>
    tasks.push({
      key: todoKeyOf.document(document.documentId),
      kind,
      document,
    });

  const verify = detail.taxDocuments.find((doc) => doc.actions.canVerify);
  if (verify) ofDocument("VERIFY", verify);
  const receipt = cashReceiptOf(detail);
  if (receipt?.actions.canRequestReceipt && !isJustRequested(receipt)) {
    ofDocument("RECEIPT", receipt);
  }
  refunds.filter(isClaimable).forEach((clawback) =>
    tasks.push({
      key: todoKeyOf.clawback(clawback.clawbackNumber),
      kind: clawback.brandStatus === "CLAIMED" ? "DEPOSIT" : "CLAIM",
      clawback,
    })
  );
  detail.taxDocuments
    .filter((doc) => doc.actions.canRegister)
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""))
    .forEach((doc) =>
      ofDocument(
        doc.type === "BRAND_TAX_INVOICE_CREDIT" ? "CREDIT" : "FEE",
        doc
      )
    );
  return tasks;
}
