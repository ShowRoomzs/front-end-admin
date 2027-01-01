import {
  ActionDialog,
  DialogHint,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import { DialogLead } from "@/features/order/components/shared/detailParts";
import type { OrderTodo } from "@/features/order/types";
import {
  parseInvoices,
  type PastedInvoice,
} from "@/features/order/utils/pasteInvoices";
import { useState } from "react";

/** 송장번호 붙여 넣기 — 목록의 칸만 채운다. 등록은 목록에서 확인한 뒤에 한다 */
export function PasteInvoiceDialog(props: {
  tasks: Array<OrderTodo>;
  onClose: () => void;
  onFill: (invoices: Map<number, Array<PastedInvoice>>) => void;
}) {
  const { tasks, onClose, onFill } = props;
  const [text, setText] = useState("");
  const invoices = parseInvoices(text, tasks);
  const missing = tasks.filter((task) => !invoices.has(task.deliveryGroupId));

  return (
    <ActionDialog
      title="송장번호 붙여 넣기"
      confirmLabel="채우기"
      canConfirm={invoices.size > 0}
      onClose={onClose}
      onConfirm={() => onFill(invoices)}
    >
      <DialogLead>
        브랜드가 보낸 글이나 엑셀 칸을 그대로 붙여 넣습니다. 주문번호를 보고
        맞는 줄에 채웁니다.
      </DialogLead>
      <div className="mt-3 [&>textarea]:min-h-[216px]">
        <label htmlFor="paste-invoices" className="sr-only">
          붙여 넣을 글
        </label>
        <DialogTextarea id="paste-invoices" value={text} onChange={setText} />
      </div>
      {text.trim() !== "" && (
        <DialogHint>
          {tasks.length}건 가운데 {invoices.size}건을 찾았습니다.
          {missing.length > 0 &&
            ` 송장번호가 없는 주문: ${missing.map((task) => task.orderNumber).join(", ")}.`}
        </DialogHint>
      )}
      <DialogHint>
        목록의 송장번호 칸만 채웁니다. 등록은 목록에서 확인한 뒤에 합니다.
      </DialogHint>
    </ActionDialog>
  );
}
