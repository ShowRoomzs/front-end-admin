import type {
  ClawbackListItem,
  SettlementDetail,
  TaxDocument,
} from "@/features/settlement/types";
import {
  claimKey,
  documentKey,
  isClaimable,
  resendKey,
} from "@/features/settlement/utils/board";
import { cashReceiptOf } from "@/features/settlement/utils/view";

/** 이 정산에서 운영자가 할 일 — 하나가 「지금」에 열리고 나머지는 「운영자 처리」에 남는다 */
export type DetailTask = { key: string } & (
  | { kind: "RESEND" }
  | { kind: "VERIFY" | "FEE" | "CREDIT" | "RECEIPT"; document: TaxDocument }
  | { kind: "CLAIM"; clawback: ClawbackListItem }
);

export const TASK_TEXT: Record<DetailTask["kind"], string> = {
  RESEND: "다시 보내기",
  VERIFY: "세금계산서 확인",
  RECEIPT: "현금영수증 요청",
  CLAIM: "청구 완료 처리",
  CREDIT: "수정세금계산서 등록",
  FEE: "수수료 세금계산서 등록",
};

export function detailTasks(
  detail: SettlementDetail,
  refunds: Array<ClawbackListItem>
): Array<DetailTask> {
  const tasks: Array<DetailTask> = [];
  if (detail.rail.failedPayout) {
    tasks.push({ key: resendKey(detail.settlementId), kind: "RESEND" });
  }
  const ofDocument = (
    kind: "VERIFY" | "FEE" | "CREDIT" | "RECEIPT",
    document: TaxDocument
  ) => tasks.push({ key: documentKey(document.documentId), kind, document });

  const verify = detail.taxDocuments.find((doc) => doc.actions.canVerify);
  if (verify) ofDocument("VERIFY", verify);
  const receipt = cashReceiptOf(detail);
  if (receipt?.submitOverdue) ofDocument("RECEIPT", receipt);
  refunds.filter(isClaimable).forEach((clawback) =>
    tasks.push({
      key: claimKey(clawback.clawbackNumber),
      kind: "CLAIM",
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
