import { KvList, KvRow } from "@/common/components/Panel/PanelSide";
import {
  DetailBody,
  DetailSection,
  PanelLink,
  QuoteBox,
} from "@/common/components/Panel/StatusBlocks";
import { formatEventTime } from "@/common/utils/dueText";
import { claimDetailPath } from "@/features/claim/constants/params";
import { useGetClaimDetail } from "@/features/claim/hooks/useAdminClaimQueries";
import { refundRows, splitCounts } from "@/features/claim/utils/view";
import {
  AmountTable,
  DealHeading,
  InvoiceText,
  Note,
  ProductTable,
} from "@/features/order/components/shared/detailParts";
import {
  consumerPath,
  orderDetailPath,
} from "@/features/order/constants/params";
import type { AdminOrderDetail } from "@/features/order/types";
import { formatWon } from "@/features/order/utils/format";
import { PaymentTable } from "@/features/refund/components/detail/PaymentTable";
import { refundDetailPath } from "@/features/refund/constants/params";
import { useGetRefundDetail } from "@/features/refund/hooks/useAdminRefund";
import type { RefundDetail } from "@/features/refund/types";
import {
  claimEvent,
  manualRecord,
  refundStateLabel,
} from "@/features/refund/utils/view";

/** 상세 왼쪽 — 왜 · 얼마를 · 어느 결제에서 돌려주는지 */
export function RefundMain(props: {
  detail: RefundDetail;
  order: AdminOrderDetail | undefined;
  /** 이번 환불액 — 결제가 없고 주문도 못 받았으면 모른다 */
  amount: number | null;
}) {
  const { detail, order, amount } = props;
  const { reason, source, freightAdjustment, method } = detail;
  const { data: claim } = useGetClaimDetail(source.claimId);
  const { data: paired } = useGetRefundDetail(detail.pairedRefundTaskId);
  const group = order?.groups.find(
    (item) => item.deliveryGroupId === detail.order.deliveryGroupId
  );
  const approvedAt = group?.history
    .filter((row) => row.eventType === "CANCEL_REQUEST_APPROVED")
    .at(-1)?.occurredAt;
  // 나눠 판정한 건은 처리 이력에 몇 개씩인지 적는다
  const passed =
    claim && !splitCounts(claim)
      ? claimEvent(claim, "INSPECTION_PASSED")
      : undefined;
  const arrived = claimEvent(claim, "ARRIVED");
  const isTransfer = method === "BANK_TRANSFER";
  const manual = manualRecord(detail);
  const { rejection } = detail;

  const claimItems = claim?.claim.summary.orderItems.filter(
    (item) => item.claimedQuantity > 0
  );
  const products = claimItems
    ? claimItems.map((item, index) => ({
        key: index,
        name: item.productName,
        optionName: item.optionName,
        quantity: `${item.claimedQuantity}개`,
        amount: item.price * item.claimedQuantity,
      }))
    : group?.items.map((item) => ({
        key: item.orderProductId,
        name: item.productName,
        optionName: item.optionName,
        quantity: `${item.quantity}개`,
        amount: item.price * item.quantity,
      }));
  const totalQuantity =
    products?.reduce((sum, { quantity }) => sum + parseInt(quantity), 0) ?? 0;
  const productAmount = products?.reduce((sum, row) => sum + row.amount, 0);
  // 전부 취소하면 배송비도 함께 돌려준다
  const deliveryFee =
    !claimItems && group && productAmount !== undefined && amount !== null
      ? amount - productAmount
      : 0;
  // 반품은 왜 이만큼인지 풀어 적는다 — 이 환불의 금액과 맞을 때만
  const amountRows =
    claim && claim.claim.refund?.requestExpectedAmount === amount && !isTransfer
      ? refundRows(claim)
      : !isTransfer &&
          productAmount !== undefined &&
          (deliveryFee === 0
            ? productAmount === amount
            : deliveryFee === group?.deliveryFee)
        ? [
            {
              label: "상품 금액",
              note: totalQuantity > 1 ? `${totalQuantity}개` : undefined,
              amount: productAmount,
            },
            ...(deliveryFee > 0
              ? [{ label: "배송비", amount: deliveryFee }]
              : []),
          ]
        : [];

  return (
    <DetailBody>
      <section className="pb-5 pt-[18px]">
        <DealHeading
          deal={
            group ?? {
              brandName: detail.order.brandName,
              marketId: null,
              groupBuyId: null,
              groupBuyTitle: null,
              creatorId: null,
              creatorName: null,
            }
          }
        />
        {products && <ProductTable rows={products} />}
      </section>

      <DetailSection title="환불 사유">
        {reason?.detail && <QuoteBox>{reason.detail}</QuoteBox>}
        <div className={reason?.detail ? "mt-2.5" : undefined}>
          <KvList labelWidth={128}>
            {reason && (
              <KvRow label="환불 요청">
                {[reason.requestedByName, formatEventTime(reason.requestedAt)]
                  .filter(Boolean)
                  .join(" · ")}
              </KvRow>
            )}
            {source.cancelRequestId !== null && approvedAt && (
              <KvRow label="취소 승인">
                {detail.order.brandName} · {formatEventTime(approvedAt)}
              </KvRow>
            )}
            {!reason && passed && (
              <KvRow label="검수 통과">
                {detail.order.brandName} · {formatEventTime(passed.occurredAt)}
              </KvRow>
            )}
            {!reason && passed && arrived && (
              <KvRow label="돌려받음">
                {formatEventTime(arrived.occurredAt)}
              </KvRow>
            )}
            {reason?.code === "NOT_RECEIVED" &&
              group?.shipping.trackingNumber && (
                <KvRow label="택배사 조회">
                  <InvoiceText
                    {...group.shipping}
                    trackingNumber={group.shipping.trackingNumber}
                  />
                </KvRow>
              )}
            {source.claimId !== null ? (
              <KvRow label="반품·교환">
                <PanelLink to={claimDetailPath(source.claimId)}>
                  {claim?.claim.summary.claimNumber ??
                    source.ref ??
                    "반품·교환 상세"}
                </PanelLink>
              </KvRow>
            ) : (
              source.ref && <KvRow label="요청 번호">{source.ref}</KvRow>
            )}
            <KvRow label="주문">
              <PanelLink to={orderDetailPath(detail.order.orderId)}>
                {detail.order.orderNumber}
              </PanelLink>
            </KvRow>
            {order && (
              <KvRow label="소비자">
                {order.consumer.name}{" "}
                <PanelLink to={consumerPath(order.consumer.userId)}>
                  소비자 상세
                </PanelLink>
              </KvRow>
            )}
          </KvList>
        </div>
      </DetailSection>

      {manual && (
        <DetailSection title="직접 환불한 내용">
          <QuoteBox>{manual.detail ?? "적은 내용이 없습니다"}</QuoteBox>
        </DetailSection>
      )}
      {rejection && (
        <DetailSection title="거절 사유">
          <QuoteBox>{rejection.reason ?? "적은 내용이 없습니다"}</QuoteBox>
        </DetailSection>
      )}

      {amount !== null && (
        <DetailSection
          title={
            isTransfer
              ? "보낼 금액"
              : detail.status === "VOID"
                ? "환불하려던 금액"
                : "환불 금액"
          }
        >
          <AmountTable
            rows={amountRows}
            totalLabel={
              isTransfer
                ? "보낼 금액"
                : detail.status === "VOID"
                  ? "합계"
                  : "환불 금액"
            }
            total={amount}
          />
          {(freightAdjustment || paired) && (
            <div className="mt-2.5">
              <KvList labelWidth={128}>
                {freightAdjustment && (
                  <KvRow label="배송비 부담 바뀜">
                    {freightAdjustment.direction === "CHARGE_CONSUMER"
                      ? "소비자가 부담 · 환불 금액에서 뺌"
                      : "브랜드가 부담 · 소비자에게 돌려줌"}{" "}
                    {formatWon(freightAdjustment.amount)}
                  </KvRow>
                )}
                {paired && (
                  <KvRow
                    label={isTransfer ? "PG로 환불한 금액" : "계좌로 보낼 금액"}
                  >
                    {paired.target && `${formatWon(paired.target.amount)} · `}
                    {refundStateLabel(paired)}{" "}
                    <PanelLink to={refundDetailPath(paired.refundTaskId)}>
                      {paired.refundNo}
                    </PanelLink>
                    <Note>이 환불에 들어 있지 않음</Note>
                  </KvRow>
                )}
              </KvList>
            </div>
          )}
        </DetailSection>
      )}

      {!isTransfer && (
        <DetailSection title="결제">
          <PaymentTable detail={detail} />
          {detail.additionalPayments.length > 0 && (
            <KvList labelWidth={128}>
              {detail.additionalPayments.map((charge) => (
                <KvRow key={charge.chargeId} label={charge.typeLabel}>
                  {formatWon(charge.amount)} · {charge.statusLabel}
                  {charge.note && <Note>{charge.note}</Note>}
                </KvRow>
              ))}
            </KvList>
          )}
        </DetailSection>
      )}
    </DetailBody>
  );
}
