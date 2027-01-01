import { CopyButton } from "@/common/components/Panel/CopyButton";
import { KvList, KvRow } from "@/common/components/Panel/PanelSide";
import { LINK_CLASS } from "@/common/components/Panel/panelStyle";
import { PanelLink, StepTrail } from "@/common/components/Panel/StatusBlocks";
import { formatEventTime } from "@/common/utils/dueText";
import { claimDetailPath } from "@/features/claim/constants/params";
import {
  DealHeading,
  Note,
  ProductTable,
} from "@/features/order/components/shared/detailParts";
import { trackingUrlOf } from "@/features/order/constants/labels";
import type {
  AdminOrderDetail,
  AdminOrderGroupDetail,
  AdminOrderItem,
  AdminOrderShipment,
  DeliveryCarrier,
} from "@/features/order/types";
import {
  formatInvoice,
  formatMonthDay,
  formatWon,
  toEventTime,
} from "@/features/order/utils/format";
import {
  getShipItems,
  isSplitShipping,
} from "@/features/order/utils/shipItems";
import { orderSteps } from "@/features/order/utils/view";
import { cn } from "@/lib/utils";
import dayjs from "dayjs";
import type { ReactNode } from "react";

/** 상품 옆에 적는 상태 — 취소 · 반품된 것과 진행 중인 반품·교환만 */
function itemNote(item: AdminOrderItem, group: AdminOrderGroupDetail) {
  if (group.cancelRequest?.orderProductIds.includes(item.orderProductId)) {
    return <b className="font-semibold text-sz-warning-text">취소 요청</b>;
  }
  if (item.status === "CANCELLED") {
    return group.status === "CANCELLED"
      ? null
      : (item.cancelTypeLabel ?? "취소");
  }
  if (item.returnedQuantity > 0) return `반품 ${item.returnedQuantity}개`;
  const claim = group.activeClaims.find(
    (row) => row.orderProductId === item.orderProductId
  );
  return (
    claim &&
    `${claim.type === "RETURN" ? "반품" : "교환"} · ${claim.statusLabel}`
  );
}

/** 송장 한 장 — 택배사 이름 · 번호 · [복사] · 택배사 조회 */
function InvoiceText(props: {
  carrier: DeliveryCarrier | null;
  carrierLabel: string | null;
  trackingNumber: string;
}) {
  const { carrier, carrierLabel, trackingNumber } = props;
  const url = trackingUrlOf(carrier, trackingNumber);
  return (
    <>
      {carrierLabel} {formatInvoice(trackingNumber)}
      <CopyButton text={trackingNumber} />
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className={cn(LINK_CLASS, "ml-2 text-[12px]")}
        >
          택배사 조회 ↗
        </a>
      )}
    </>
  );
}

const daysSince = (at: string) =>
  toEventTime(dayjs().toISOString())
    .startOf("day")
    .diff(toEventTime(at).startOf("day"), "day");

/** 취소 요청으로 멈춘 발송 기한에 남은 시간 — 「 · 남은 2일 12시간」 */
function remainingText(dueAt: string | null, pausedAt: string | undefined) {
  if (!dueAt || !pausedAt) return " · 취소 요청 중";
  const hours = toEventTime(dueAt).diff(toEventTime(pausedAt), "hour");
  if (hours < 0) return " · 취소 요청 중";
  return ` · 남은 ${[
    hours >= 24 && `${Math.floor(hours / 24)}일`,
    `${hours % 24}시간`,
  ]
    .filter(Boolean)
    .join(" ")}`;
}

function ShipDueRow(props: { group: AdminOrderGroupDetail }) {
  const { shipping, cancelRequest } = props.group;
  return (
    <KvRow label="발송 기한">
      {shipping.shipDuePaused
        ? `멈춤${remainingText(shipping.shipDueAt, cancelRequest?.requestedAt)}`
        : shipping.shipDueAt
          ? formatEventTime(shipping.shipDueAt)
          : "공구가 끝나면 정해짐"}
      {shipping.shipDueAt && shipping.shipDuePaused && (
        <Note>원래 {formatEventTime(shipping.shipDueAt)}</Note>
      )}
      {shipping.shipDueAt && !shipping.shipDuePaused && (
        <Note>
          {shipping.groupBuyClosedAt &&
            `공구 종료 ${formatMonthDay(shipping.groupBuyClosedAt)} + `}
          {shipping.shipDueBusinessDays}영업일
        </Note>
      )}
    </KvRow>
  );
}

/** 송장 한 장의 배송 — 추적 시각 · 등록한 쪽 · 배송완료 확인 방법은 서버가 대표 송장에만 준다 */
function ParcelInfo(props: {
  group: AdminOrderGroupDetail;
  parcel: AdminOrderShipment;
}) {
  const { group, parcel } = props;
  const main =
    group.shipping.trackingNumber === parcel.trackingNumber
      ? group.shipping
      : null;
  return (
    <ParcelBlock
      name={parcel.items.map((item) => item.productName).join(", ")}
      status={parcel.statusLabel}
    >
      <KvRow label="송장">
        <InvoiceText {...parcel} />
      </KvRow>
      {parcel.deliveredAt ? (
        <KvRow label="배송완료">
          {formatEventTime(parcel.deliveredAt)}
          {main?.deliveredSourceLabel && (
            <Note>{main.deliveredSourceLabel}</Note>
          )}
        </KvRow>
      ) : (
        <KvRow label="마지막 기록">
          {[
            main?.lastTrackingAt && formatEventTime(main.lastTrackingAt),
            (main?.lastTrackingAt && main.lastTrackingLabel) ||
              parcel.lastLocation,
          ]
            .filter(Boolean)
            .join(" · ") || "아직 기록 없음"}
          {!!parcel.stall?.daysStalled && (
            <Note>{parcel.stall.daysStalled}일째 기록 없음</Note>
          )}
        </KvRow>
      )}
      {parcel.shippedAt && (
        <KvRow label="송장 등록">
          {[
            formatEventTime(parcel.shippedAt),
            main && (main.invoiceSource === "ADMIN" ? "운영자" : "브랜드"),
          ]
            .filter(Boolean)
            .join(" · ")}
        </KvRow>
      )}
    </ParcelBlock>
  );
}

function ParcelBlock(props: {
  name: string;
  status: string;
  children: ReactNode;
}) {
  return (
    <div className="border-t border-sz-n-100 pb-2.5 pt-2.5">
      <p className="mb-1 text-[13px] leading-6">
        <b className="mr-2.5 font-semibold">{props.name}</b>
        <span className="text-sz-n-600">{props.status}</span>
      </p>
      <KvList labelWidth={116}>{props.children}</KvList>
    </div>
  );
}

/** 배송 — 상품마다 송장이 다르거나 일부만 보냈으면 송장마다 나누고, 아직 보내지 않은 상품을 마지막에 적는다 */
function Shipping(props: { group: AdminOrderGroupDetail }) {
  const { group } = props;
  const isSplit = isSplitShipping(group);
  const left = isSplit ? getShipItems(group) : [];
  const count = group.shipments.length + (left.length > 0 ? 1 : 0);
  return (
    <>
      <h3 className="mb-1.5 mt-5 text-[13px] font-semibold leading-6">
        배송{isSplit && ` ${count}`}
      </h3>
      {isSplit &&
        group.shipments.map((parcel) => (
          <ParcelInfo key={parcel.shipmentId} group={group} parcel={parcel} />
        ))}
      {left.length > 0 && (
        <ParcelBlock
          name={left.map((item) => item.productName).join(", ")}
          status="보내기 전"
        >
          <ShipDueRow group={group} />
          <KvRow label="송장">
            {group.cancelRequest
              ? "취소 요청 중에는 등록할 수 없음"
              : "아직 등록되지 않음"}
          </KvRow>
        </ParcelBlock>
      )}
      <ShippingInfo group={group} isSplit={isSplit} />
    </>
  );
}

/** 배송 줄 — `isSplit`이면 송장마다 적은 것은 빼고 주문 전체의 것만 */
function ShippingInfo(props: {
  group: AdminOrderGroupDetail;
  isSplit: boolean;
}) {
  const { group, isSplit } = props;
  const { shipping, purchaseConfirm, cancelRequest, cancel } = group;
  const isBeforeShip = group.status === "NEW" || group.status === "PREPARING";

  return (
    <KvList labelWidth={116}>
      {isBeforeShip && !isSplit && <ShipDueRow group={group} />}
      {group.status === "CANCELLED" && cancel && (
        <>
          <KvRow label="취소">
            {cancel.cancelTypeLabel} · {formatEventTime(cancel.cancelledAt)}
          </KvRow>
          {group.refunds
            .filter((refund) => refund.status !== "VOID")
            .map((refund) => (
              <KvRow key={refund.refundTaskId} label="환불">
                {formatWon(refund.amount)} · {refund.originLabel}
              </KvRow>
            ))}
        </>
      )}
      {!isSplit &&
        (group.status !== "CANCELLED" || shipping.trackingNumber) && (
          <KvRow label="송장">
            {group.shipments.length > 1 ? (
              group.shipments.map((row) => (
                <span key={row.shipmentId} className="block">
                  <InvoiceText {...row} />
                  <Note>{row.statusLabel}</Note>
                </span>
              ))
            ) : shipping.trackingNumber ? (
              <InvoiceText
                {...shipping}
                trackingNumber={shipping.trackingNumber}
              />
            ) : cancelRequest ? (
              "취소 요청 중에는 등록할 수 없음"
            ) : (
              "아직 등록되지 않음"
            )}
          </KvRow>
        )}
      {!isSplit &&
        group.shippedItemCount > 0 &&
        group.shippedItemCount < group.itemCount && (
          <KvRow label="보낸 상품">
            {group.itemCount}개 중 {group.shippedItemCount}개
          </KvRow>
        )}
      {!isSplit && shipping.deliveredAt && (
        <KvRow label="배송완료">
          {formatEventTime(shipping.deliveredAt)}
          <Note>
            {[
              shipping.deliveredSourceLabel,
              !!shipping.deliveredAtDisputeCount &&
                `수정 ${shipping.deliveredAtDisputeCount}회`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </Note>
        </KvRow>
      )}
      {!isSplit && shipping.trackingNumber && !shipping.deliveredAt && (
        <KvRow label="마지막 기록">
          {shipping.lastTrackingAt
            ? [
                formatEventTime(shipping.lastTrackingAt),
                shipping.lastTrackingLabel,
              ]
                .filter(Boolean)
                .join(" · ")
            : "아직 기록 없음"}
          {shipping.trackingAlert === "STALLED" && shipping.lastTrackingAt && (
            <Note>{daysSince(shipping.lastTrackingAt)}일째 기록 없음</Note>
          )}
        </KvRow>
      )}
      {!isSplit && shipping.shippedAt && (
        <KvRow label="송장 등록">
          {[
            formatEventTime(shipping.shippedAt),
            shipping.invoiceSource === "ADMIN" ? "운영자" : "브랜드",
          ].join(" · ")}
        </KvRow>
      )}
      {shipping.returnDetectedAt && (
        <KvRow label="반송">
          {formatEventTime(shipping.returnDetectedAt)} 감지
          {shipping.returnCompletedAt &&
            ` · ${formatEventTime(shipping.returnCompletedAt)} 완료`}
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
      <Shipping group={group} />
    </section>
  );
}
