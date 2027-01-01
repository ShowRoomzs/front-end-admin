import { KvRow } from "@/common/components/Panel/PanelSide";
import { LINK_CLASS, TEXT_OVER } from "@/common/components/Panel/panelStyle";
import { SETTLEMENT_PATH } from "@/features/influencerMember/constants/params";
import type { PendingCashReceipt } from "@/features/influencerMember/types";
import { Sub } from "@/features/memberShared/components/panel/MemberSections";
import { wallMonthDay } from "@/features/memberShared/utils/format";
import { settlementPath } from "@/features/memberShared/utils/related";
import { Link } from "react-router-dom";

/** 「제출 기한 08.07 지남」 · 「제출 기한 08.16까지」. 기한이 지났을 때만 빨갛다 */
const receiptDue = ({ earliestDueDate, overdue }: PendingCashReceipt) =>
  `제출 기한 ${wallMonthDay(earliestDueDate)}${overdue ? " 지남" : "까지"}`;

/** 탈퇴 신청 칸의 「현금영수증 — 미제출 1건 ↗」(AF-58) */
export function CashReceiptRow({ receipt }: { receipt: PendingCashReceipt }) {
  return (
    <KvRow label="현금영수증">
      <Link
        to={
          receipt.settlementId === null
            ? SETTLEMENT_PATH
            : settlementPath(receipt.settlementId)
        }
        className={
          receipt.overdue ? `${TEXT_OVER} hover:underline` : LINK_CLASS
        }
      >
        미제출 {receipt.count}건 ↗
      </Link>
      <Sub>{receiptDue(receipt)}</Sub>
    </KvRow>
  );
}

/** 탈퇴 승인 창의 회색 칸(시안 16 C1-b) — 승인을 막지는 않는다 */
export function CashReceiptNotice(props: { receipt: PendingCashReceipt }) {
  const { receipt } = props;
  return (
    <>
      <strong className={receipt.overdue ? TEXT_OVER : "font-semibold"}>
        현금영수증 미제출 {receipt.count}건
      </strong>{" "}
      · {receiptDue(receipt)}
      <br />
      승인하면 연락처가 바로 파기되어 제출을 요청하기 어렵습니다. 발급이 어려운
      사정이 있으면 그대로 승인합니다.
    </>
  );
}
