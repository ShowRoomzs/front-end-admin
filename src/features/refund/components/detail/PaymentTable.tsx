import { CopyButton } from "@/common/components/Panel/CopyButton";
import { formatWon } from "@/features/order/utils/format";
import type { RefundDetail } from "@/features/refund/types";

/** 결제 — 이번 환불을 빼고 얼마가 남는지 */
export function PaymentTable(props: { detail: RefundDetail }) {
  const { target, status } = props.detail;
  if (!target) {
    return (
      <p className="text-[13px] leading-5 text-sz-n-600">
        취소할 결제가 없습니다
      </p>
    );
  }
  // 거절한 환불은 돈이 나가지 않는다
  const amount = status === "VOID" ? 0 : target.amount;
  // 이미 환불했으면 취소 누계에 이번 금액이 들어 있다
  const before =
    status === "DONE"
      ? Math.max(0, target.cancelledAmount - amount)
      : target.cancelledAmount;
  const left = Math.max(0, target.paymentAmount - before - amount);
  return (
    <table className="w-full table-fixed text-left text-[12px] tabular-nums text-sz-n-900">
      <colgroup>
        <col className="w-[17%]" />
        <col />
        <col className="w-[14%] max-[1439px]:w-[14.5%]" />
        <col className="w-[13%] max-[1439px]:w-[14.5%]" />
        <col className="w-[13%] max-[1439px]:w-[14.5%]" />
        <col className="w-[13%] max-[1439px]:w-[14.5%]" />
      </colgroup>
      <thead className="text-sz-n-600">
        <tr className="[&>th]:border-b [&>th]:border-sz-n-200 [&>th]:py-2 [&>th]:font-medium">
          <th scope="col">결제</th>
          <th scope="col">PG 거래번호</th>
          <th scope="col" className="text-right">
            결제 금액
          </th>
          <th scope="col" className="text-right">
            앞서 환불
          </th>
          <th scope="col" className="text-right">
            이번 환불
          </th>
          <th scope="col" className="text-right">
            남는 금액
          </th>
        </tr>
      </thead>
      <tbody>
        <tr className="[&>td]:py-3.5">
          <td className="break-keep pr-2">
            {target.methodLabel}
            {target.paymentKind === "ADDITIONAL" && (
              <span className="block text-sz-n-600">추가 결제</span>
            )}
          </td>
          <td className="pr-2 text-sz-n-600 [overflow-wrap:anywhere]">
            {target.pgTxId ?? "—"}
            {target.pgTxId && <CopyButton text={target.pgTxId} />}
          </td>
          <td className="text-right">{formatWon(target.paymentAmount)}</td>
          <td className="text-right">{formatWon(before)}</td>
          <td className="text-right font-semibold">{formatWon(amount)}</td>
          <td className="text-right">{formatWon(left)}</td>
        </tr>
      </tbody>
    </table>
  );
}
