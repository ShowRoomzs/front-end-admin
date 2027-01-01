import { DueText } from "@/common/components/Panel/DueText";
import {
  KvList,
  KvRow,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import { NowTitle } from "@/common/components/Panel/StatusBlocks";
import { formatEventTime } from "@/common/utils/dueText";
import {
  BrandContactRow,
  Note,
} from "@/features/order/components/shared/detailParts";
import type {
  AdminOrderDetail,
  AdminOrderGroupDetail,
  OrderTodo,
} from "@/features/order/types";
import {
  formatMonthDay,
  formatWon,
  toEventTime,
} from "@/features/order/utils/format";
import {
  getShipItems,
  isSplitShipping,
} from "@/features/order/utils/shipItems";
import {
  cancelRequestAmount,
  groupTaskKind,
  nowTitle,
} from "@/features/order/utils/view";

function NowRows(props: {
  group: AdminOrderGroupDetail;
  stallDueAt: string | null;
  /** 취소 요청을 승인하면 돌려줄 돈 */
  requestAmount: number | null;
}) {
  const { group, stallDueAt, requestAmount } = props;
  const { shipping, cancelRequest, cancel, purchaseConfirm, stallChoice } =
    group;
  const isBeforeShip = group.status === "NEW" || group.status === "PREPARING";
  const requested = group.items.filter((item) =>
    cancelRequest?.orderProductIds.includes(item.orderProductId)
  );
  const isSplit = isSplitShipping(group);
  const left = isSplit && isBeforeShip ? getShipItems(group) : [];
  const stalled = isSplit
    ? group.shipments.filter((row) => row.stall).flatMap((row) => row.items)
    : [];
  const doneRefund = group.refunds.reduce(
    (sum, refund) => sum + (refund.status === "VOID" ? 0 : refund.amount),
    0
  );

  return (
    <KvList labelWidth={116}>
      {cancelRequest && (
        <>
          <KvRow label="응답 기한">
            <DueText
              dueAt={cancelRequest.respondDueAt}
              unit="business"
              isFull
            />
          </KvRow>
          <KvRow label="취소 요청">
            {requested
              .map((item) => `${item.productName} ${item.quantity}개`)
              .join(", ") || "주문 전체"}
            <Note>{cancelRequest.reasonLabel}</Note>
            {cancelRequest.reasonDetail && (
              <span className="block text-sz-n-700">
                {cancelRequest.reasonDetail}
              </span>
            )}
          </KvRow>
        </>
      )}
      {cancelRequest && requestAmount !== null && (
        <KvRow label="환불 예정">{formatWon(requestAmount)}</KvRow>
      )}
      {left.length > 0 && !cancelRequest && (
        <KvRow label="남은 상품">
          {left
            .map((item) => `${item.productName} ${item.quantity}개`)
            .join(", ")}
        </KvRow>
      )}
      {stalled.length > 0 && (
        <KvRow label="멈춘 상품">
          {stalled.map((item) => item.productName).join(", ")}
        </KvRow>
      )}
      {isBeforeShip && !cancelRequest && shipping.shipDueAt && (
        <KvRow label="발송 기한">
          <DueText dueAt={shipping.shipDueAt} unit="business" isFull />
        </KvRow>
      )}
      {isBeforeShip && !cancelRequest && shipping.overdueNoticeCount > 0 && (
        <KvRow label="자동 알림">
          {shipping.overdueNoticeCount}회 · 답 없음
        </KvRow>
      )}
      {stallDueAt && (
        <KvRow label="처리 기한">
          <DueText dueAt={stallDueAt} unit="business" isFull />
        </KvRow>
      )}
      {stallChoice?.state === "WAITING" && stallChoice.opensAt && (
        <KvRow label="소비자 선택">
          {formatMonthDay(stallChoice.opensAt)}부터 재발송 · 환불 선택
        </KvRow>
      )}
      {stallChoice?.state === "OPEN" && (
        <>
          <KvRow label="선택할 것">재발송 · 환불</KvRow>
          {purchaseConfirm?.dueAt && (
            <KvRow label="안 고르면">
              {formatMonthDay(purchaseConfirm.dueAt)} 자동 구매확정
            </KvRow>
          )}
        </>
      )}
      {stallChoice?.state === "CHOSEN" && (
        <KvRow label="소비자 선택">
          {stallChoice.choiceLabel}
          <Note>{formatEventTime(stallChoice.chosenAt)}</Note>
        </KvRow>
      )}
      {group.status === "DELIVERED" && purchaseConfirm && (
        <KvRow label="자동 구매확정">
          {purchaseConfirm.paused
            ? `멈춤 · 남은 ${purchaseConfirm.remainingDays ?? 0}일`
            : purchaseConfirm.dueAt
              ? formatMonthDay(purchaseConfirm.dueAt)
              : "—"}
        </KvRow>
      )}
      {group.status === "CONFIRMED" && shipping.deliveredAt && (
        <>
          <KvRow label="받은 날">{formatMonthDay(shipping.deliveredAt)}</KvRow>
          {group.actions.canOpenDefectClaim && (
            <KvRow label="하자 반품">
              {toEventTime(shipping.deliveredAt)
                .add(3, "month")
                .format("MM.DD")}
              까지
            </KvRow>
          )}
        </>
      )}
      {cancel && (
        <>
          {doneRefund > 0 && (
            <KvRow label="환불">{formatWon(doneRefund)}</KvRow>
          )}
          <KvRow label="사유">
            {[cancel.reasonLabel, cancel.reasonDetail]
              .filter(Boolean)
              .join(" · ") || "적지 않음"}
          </KvRow>
          <KvRow label="처리">{formatEventTime(cancel.cancelledAt)}</KvRow>
        </>
      )}
      {(groupTaskKind(group) !== null ||
        stallChoice?.state === "CHOSEN" ||
        (shipping.trackingAlert !== null && stallChoice?.state !== "OPEN")) && (
        <BrandContactRow marketId={group.marketId} />
      )}
    </KvList>
  );
}

/** 지금 — 누구 차례인지와 기한. 브랜드가 2곳 이상이면 브랜드마다 적는다 */
export function OrderNow(props: {
  detail: AdminOrderDetail;
  /** 소비자가 고른 것을 브랜드가 기한 안에 하지 않았을 때 */
  stallTask: OrderTodo | undefined;
}) {
  const { stallTask } = props;
  const { groups } = props.detail;
  const titleOf = (group: AdminOrderGroupDetail) =>
    stallTask?.deliveryGroupId === group.deliveryGroupId
      ? `브랜드 ${stallTask.stallChoiceLabel ?? "처리"} 기한 지남`
      : nowTitle(group);
  return (
    <PanelSection title="지금">
      {groups.map((group) => (
        <div key={group.deliveryGroupId} className="mb-3 last:mb-0">
          {groups.length > 1 ? (
            <p className="mb-1 text-[14px] leading-6">
              <b className="mr-2.5 font-semibold">{group.brandName}</b>
              {titleOf(group).replace(/^브랜드 /, "")}
            </p>
          ) : (
            <NowTitle>{titleOf(group)}</NowTitle>
          )}
          <NowRows
            group={group}
            requestAmount={cancelRequestAmount(props.detail, group)}
            stallDueAt={
              stallTask?.deliveryGroupId === group.deliveryGroupId
                ? stallTask.dueAt
                : null
            }
          />
        </div>
      ))}
    </PanelSection>
  );
}
