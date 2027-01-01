import { CopyButton } from "@/common/components/Panel/CopyButton";
import { KvList, KvRow } from "@/common/components/Panel/PanelSide";
import { PanelLink, StepTrail } from "@/common/components/Panel/StatusBlocks";
import { formatEventTime } from "@/common/utils/dueText";
import { claimDetailPath } from "@/features/claim/constants/params";
import {
  DealHeading,
  Note,
  ProductTable,
} from "@/features/order/components/shared/detailParts";
import {
  issueLabel,
  STALL_CHOICE_TEXT,
} from "@/features/order/constants/labels";
import type {
  AdminOrderDetail,
  AdminOrderGroupDetail,
  AdminOrderItem,
} from "@/features/order/types";
import { formatMonthDay } from "@/features/order/utils/format";
import { orderSteps } from "@/features/order/utils/view";

/** 상품 옆에 적는 상태 — 취소 · 반품된 것과 진행 중인 반품·교환만 */
function itemNote(item: AdminOrderItem, group: AdminOrderGroupDetail) {
  if (item.status === "CANCELLED") return item.cancelTypeLabel ?? "취소";
  if (item.returnedQuantity > 0) return `반품 ${item.returnedQuantity}개`;
  const claim = group.activeClaims.find(
    (row) => row.orderProductId === item.orderProductId
  );
  return (
    claim &&
    `${claim.type === "RETURN" ? "반품" : "교환"} · ${claim.statusLabel}`
  );
}

function ShippingInfo(props: { group: AdminOrderGroupDetail }) {
  const { group } = props;
  const { shipping, stallChoice, purchaseConfirm } = group;
  const issue = issueLabel({
    status: group.status,
    trackingAlert: shipping.trackingAlert,
  });
  const isBeforeShip = group.status === "NEW" || group.status === "PREPARING";

  return (
    <KvList labelWidth={116}>
      {isBeforeShip && (
        <KvRow label="발송 기한">
          {shipping.shipDuePaused
            ? "멈춤 · 취소 요청 중"
            : shipping.shipDueAt
              ? formatEventTime(shipping.shipDueAt)
              : "공구가 끝나면 정해짐"}
          {shipping.shipDueAt && !shipping.shipDuePaused && (
            <Note>
              {shipping.groupBuyClosedAt &&
                `공구 종료 ${formatMonthDay(shipping.groupBuyClosedAt)} + `}
              {shipping.shipDueBusinessDays}영업일
            </Note>
          )}
        </KvRow>
      )}
      <KvRow label="송장">
        {group.shipments.length > 1 ? (
          group.shipments.map((row) => (
            <span key={row.shipmentId} className="block">
              {row.carrierLabel} {row.trackingNumber}
              <CopyButton text={row.trackingNumber} />
              <Note>{row.statusLabel}</Note>
            </span>
          ))
        ) : shipping.trackingNumber ? (
          <>
            {shipping.carrierLabel} {shipping.trackingNumber}
            <CopyButton text={shipping.trackingNumber} />
          </>
        ) : (
          "아직 등록되지 않음"
        )}
      </KvRow>
      {group.shippedItemCount > 0 &&
        group.shippedItemCount < group.itemCount && (
          <KvRow label="보낸 상품">
            {group.itemCount}개 중 {group.shippedItemCount}개
          </KvRow>
        )}
      {shipping.trackingNumber && (
        <KvRow label="마지막 기록">
          {shipping.lastTrackingAt
            ? [
                shipping.lastTrackingLabel,
                formatEventTime(shipping.lastTrackingAt),
              ]
                .filter(Boolean)
                .join(" · ")
            : "아직 기록 없음"}
        </KvRow>
      )}
      {shipping.shippedAt && (
        <KvRow label="송장 등록">
          {[
            formatEventTime(shipping.shippedAt),
            shipping.invoiceSource === "ADMIN" ? "운영자" : group.brandName,
          ].join(" · ")}
        </KvRow>
      )}
      {issue && <KvRow label="배송 이상">{issue}</KvRow>}
      {stallChoice && (
        <KvRow label="소비자 선택">
          {stallChoice.state === "WAITING"
            ? STALL_CHOICE_TEXT.waiting(stallChoice.daysUntilOpen)
            : stallChoice.state === "OPEN"
              ? STALL_CHOICE_TEXT.open
              : [stallChoice.choiceLabel, formatEventTime(stallChoice.chosenAt)]
                  .filter(Boolean)
                  .join(" · ")}
        </KvRow>
      )}
      {shipping.returnDetectedAt && (
        <KvRow label="반송">
          {formatEventTime(shipping.returnDetectedAt)} 감지
          {shipping.returnCompletedAt &&
            ` · ${formatEventTime(shipping.returnCompletedAt)} 완료`}
        </KvRow>
      )}
      {shipping.deliveredAt && (
        <KvRow label="배송완료">
          {[
            formatEventTime(shipping.deliveredAt),
            shipping.deliveredSourceLabel,
          ]
            .filter(Boolean)
            .join(" · ")}
          {!!shipping.deliveredAtDisputeCount && (
            <Note>수정 {shipping.deliveredAtDisputeCount}회</Note>
          )}
        </KvRow>
      )}
      {purchaseConfirm?.confirmedAt && (
        <KvRow label="구매확정">
          {formatEventTime(purchaseConfirm.confirmedAt)}
        </KvRow>
      )}
      {group.activeClaims.map((claim) => (
        <KvRow
          key={claim.claimId}
          label={claim.type === "RETURN" ? "반품" : "교환"}
        >
          <PanelLink to={claimDetailPath(claim.claimId)}>
            {claim.claimNumber}
          </PanelLink>{" "}
          · {claim.statusLabel}
        </KvRow>
      ))}
    </KvList>
  );
}

/** 상세 왼쪽 — 브랜드 한 곳의 상품과 배송. 브랜드가 2곳 이상이면 단계와 하위주문번호도 여기에 적는다 */
export function OrderGroupSection(props: {
  detail: AdminOrderDetail;
  group: AdminOrderGroupDetail;
}) {
  const { detail, group } = props;
  const isMulti = detail.groups.length > 1;

  return (
    <section className="border-t border-sz-n-200 pb-5 pt-[18px] first:border-t-0">
      <DealHeading deal={group}>
        {isMulti && (
          <>
            <StepTrail {...orderSteps(group)} />
            <span className="whitespace-nowrap text-[13px] tabular-nums text-sz-n-600">
              {group.subOrderNumber}
              <CopyButton text={group.subOrderNumber} />
            </span>
          </>
        )}
      </DealHeading>
      <ProductTable
        rows={group.items.map((item) => ({
          key: item.orderProductId,
          name: item.productName,
          optionName: item.optionName,
          quantity: `${item.quantity}개`,
          amount: item.price * item.quantity,
          note: itemNote(item, group),
        }))}
        deliveryFee={group.deliveryFee}
      />
      <h3 className="mb-1.5 mt-5 text-[13px] font-semibold leading-6">배송</h3>
      <ShippingInfo group={group} />
    </section>
  );
}
