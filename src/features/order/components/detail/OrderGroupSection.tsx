import { CopyButton } from "@/common/components/Panel/CopyButton";
import { KvList, KvRow } from "@/common/components/Panel/PanelSide";
import { StepTrail } from "@/common/components/Panel/StatusBlocks";
import { formatEventTime } from "@/common/utils/dueText";
import {
  ActiveClaimShipping,
  ExchangeOption,
} from "@/features/order/components/detail/ActiveClaimRows";
import {
  DealHeading,
  InvoiceText,
  Note,
  ProductTable,
} from "@/features/order/components/shared/detailParts";
import type {
  AdminOrderDetail,
  AdminOrderGroupDetail,
  AdminOrderItem,
  AdminOrderShipment,
} from "@/features/order/types";
import {
  formatMonthDay,
  formatWon,
  toEventTime,
} from "@/features/order/utils/format";
import { findParcelEvent } from "@/features/order/utils/history";
import {
  getShipItems,
  isSplitShipping,
} from "@/features/order/utils/shipItems";
import { orderSteps } from "@/features/order/utils/view";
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
    claim && (
      <b className="font-semibold text-sz-warning-text">
        {claim.type === "RETURN" ? "반품" : "교환"} {claim.statusLabel}
      </b>
    )
  );
}

/** 교환 중이면 바꿀 옵션까지 */
function optionOf(item: AdminOrderItem, group: AdminOrderGroupDetail) {
  const claim = group.activeClaims.find(
    (row) =>
      row.type === "EXCHANGE" && row.orderProductId === item.orderProductId
  );
  return claim ? (
    <ExchangeOption claim={claim} from={item.optionName} />
  ) : (
    item.optionName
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

/** 소비자가 고르는 중 — 멈춘 것은 「지금」의 일이라 날수를 적지 않는다(시안 B4) */
const isChoosing = (group: AdminOrderGroupDetail) =>
  group.stallChoice?.state === "OPEN";

/** 마지막 기록 — 「대전 허브 · 09.02 09:40」. 멈춘 날을 뒤에 적을 때만 시각이 먼저다(시안 B3 · B12) */
function LastTracking(props: {
  at: string | null | undefined;
  place: string | null | undefined;
  stalledDays: number | null;
}) {
  const { at, place, stalledDays } = props;
  const parts = [place, at && formatEventTime(at)];
  if (stalledDays) parts.reverse();
  return (
    <>
      {parts.filter(Boolean).join(" · ") || "아직 기록 없음"}
      {!!stalledDays && <Note>{stalledDays}일째 기록 없음</Note>}
    </>
  );
}

/** 송장 한 장의 배송 — 추적 시각은 서버가 대표 송장에만 준다. 등록한 쪽과 배송완료 확인 방법은 처리 이력에서 찾는다 */
function ParcelInfo(props: {
  group: AdminOrderGroupDetail;
  parcel: AdminOrderShipment;
}) {
  const { group, parcel } = props;
  const main =
    group.shipping.trackingNumber === parcel.trackingNumber
      ? group.shipping
      : null;
  const registered = findParcelEvent(
    group,
    "INVOICE_REGISTERED",
    parcel.trackingNumber
  );
  const isAutoDelivered = !!findParcelEvent(
    group,
    "DELIVERED",
    parcel.trackingNumber
  )?.detail?.startsWith("자동 확인");
  const source = main?.invoiceSource ?? registered?.actorType;
  const deliveredNote =
    main?.deliveredSourceLabel ?? (isAutoDelivered ? "자동 확인" : null);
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
          {deliveredNote && <Note>{deliveredNote}</Note>}
        </KvRow>
      ) : (
        <KvRow label="마지막 기록">
          <LastTracking
            at={main?.lastTrackingAt}
            place={
              (main?.lastTrackingAt && main.lastTrackingLabel) ||
              parcel.lastLocation
            }
            stalledDays={
              isChoosing(group) ? null : (parcel.stall?.daysStalled ?? null)
            }
          />
        </KvRow>
      )}
      {parcel.shippedAt && (
        <KvRow label="송장 등록">
          {[
            formatEventTime(parcel.shippedAt),
            source && (source === "ADMIN" ? "운영자" : "브랜드"),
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
  const hasClaim = group.activeClaims.length > 0;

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
          <KvRow label={hasClaim ? "처음 배송" : "송장"}>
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
          <LastTracking
            at={shipping.lastTrackingAt}
            place={shipping.lastTrackingAt && shipping.lastTrackingLabel}
            stalledDays={
              shipping.trackingAlert === "STALLED" &&
              shipping.lastTrackingAt &&
              !isChoosing(group)
                ? daysSince(shipping.lastTrackingAt)
                : null
            }
          />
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
      {/* 번호와 단계는 상품 옆과 오른쪽 「지금」에 있다 */}
      {group.activeClaims.map((claim) => (
        <ActiveClaimShipping key={claim.claimId} claim={claim} />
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
          optionName: optionOf(item, group),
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
