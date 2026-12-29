import { KvRow } from "@/common/components/Panel/PanelSide";
import { LINK_CLASS, TEXT_OVER } from "@/common/components/Panel/panelStyle";
import { useFormatDue } from "@/common/hooks/useDue";
import type { PendingCashReceipt } from "@/features/influencerMember/types";
import { Sub } from "@/features/memberShared/components/panel/MemberSections";
import { settlementPath } from "@/features/memberShared/utils/related";
import { Link } from "react-router-dom";

/** 「제출 기한 08.07 지남」 · 「제출 기한 08.16까지」. 기한이 지났을 때만 빨갛다 */
function useReceiptDue({ dueAt }: PendingCashReceipt) {
  const due = useFormatDue()(dueAt);
  const isOver = due.tone === "over";
  return {
    isOver,
    text: `제출 기한 ${due.date}${isOver ? " 지남" : "까지"}`,
  };
}

/** 탈퇴 신청 칸의 「현금영수증 — 미제출 1건 ↗」(AF-58) */
export function CashReceiptRow({ receipt }: { receipt: PendingCashReceipt }) {
  const { isOver, text } = useReceiptDue(receipt);
  return (
    <KvRow label="현금영수증">
      <Link
        to={settlementPath(receipt.settlementId)}
        className={isOver ? `${TEXT_OVER} hover:underline` : LINK_CLASS}
      >
        미제출 {receipt.count}건 ↗
      </Link>
      <Sub>{text}</Sub>
    </KvRow>
  );
}

/** 탈퇴 승인 창의 회색 칸(시안 16 C1-b) — 승인을 막지는 않는다 */
export function CashReceiptNotice(props: { receipt: PendingCashReceipt }) {
  const { receipt } = props;
  const { isOver, text } = useReceiptDue(receipt);
  return (
    <>
      <strong className={isOver ? TEXT_OVER : "font-semibold"}>
        현금영수증 미제출 {receipt.count}건
      </strong>{" "}
      · {text}
      <br />
      승인하면 연락처가 바로 파기되어 제출을 요청하기 어렵습니다. 발급이 어려운
      사정이 있으면 그대로 승인합니다.
    </>
  );
}
