import { CopyButton } from "@/common/components/Panel/CopyButton";
import { DueText } from "@/common/components/Panel/DueText";
import {
  KvList,
  KvRow,
  PanelSection,
  PanelSide,
} from "@/common/components/Panel/PanelSide";
import { SideList } from "@/common/components/Panel/SideList";
import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import {
  FOCUS_RING_INSET,
  PANEL_BTN,
} from "@/common/components/Panel/panelStyle";
import { formatEventTime } from "@/common/utils/dueText";
import { formatDateOnly } from "@/common/utils/formatDate";
import { useGetClaimDetail } from "@/features/claim/hooks/useAdminClaimQueries";
import { useConsumerDetail } from "@/features/consumer/hooks/useConsumerDetail";
import { useInquiryRows } from "@/features/inquiry/hooks/useInquiryQueries";
import type { InquiryDetail } from "@/features/inquiry/types/inquiry";
import { useGetOrderDetail } from "@/features/order/hooks/useOrderQueries";
import type { AdminOrderGroupDetail } from "@/features/order/types";
import { useGetRefundDetail } from "@/features/refund/hooks/useAdminRefund";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

/** 시안 06 오른쪽 — 문의가 가리키는 주문 · 반품 · 정지 · 환불과 이 소비자의 문의 */
export default function InquirySide(props: {
  /** 왼쪽에서 고른 문의의 소비자 */
  inquiry: InquiryDetail;
  onView: (inquiryId: number) => void;
}) {
  const { inquiry, onView } = props;
  const { rows, counts, hasMore, isLoadingMore, isLoading, loadMore } =
    useInquiryRows({
      status: "ALL",
      type: null,
      keyword: "",
      userId: String(inquiry.userId),
    });

  return (
    <PanelSide>
      <SideList
        scrollKey={String(inquiry.userId)}
        hasMore={hasMore}
        isLoadingMore={isLoadingMore}
        onLoadMore={loadMore}
      >
        <div className="px-5 pb-1.5 pt-1.5">
          <LinkedWork inquiry={inquiry} />
        </div>
        <section className="border-t border-sz-n-200 pb-3 pt-4">
          <h3 className="mb-1.5 px-5 text-[13px] font-semibold leading-6 text-sz-n-900">
            이 소비자의 문의
            {rows.length > 1 && (
              <b className="ml-1 font-semibold tabular-nums text-sz-accent-600">
                {counts?.all.toLocaleString()}
              </b>
            )}
          </h3>
          {rows.length > 1 ? (
            rows.map((row) => (
              <button
                key={row.inquiryId}
                type="button"
                aria-current={row.inquiryId === inquiry.inquiryId || undefined}
                onClick={() => onView(row.inquiryId)}
                className={cn(
                  "block w-full cursor-pointer px-5 py-2 text-left leading-5",
                  FOCUS_RING_INSET,
                  row.inquiryId === inquiry.inquiryId
                    ? "bg-sz-accent-50"
                    : "hover:bg-sz-n-50"
                )}
              >
                <span className="flex justify-between gap-2 text-[12px] tabular-nums text-sz-n-600">
                  {formatEventTime(row.createdAt).slice(0, -6)} ·{" "}
                  {row.sanctionAppeal ? "이용 정지" : row.typeName}
                  {row.status === "WAITING" && (
                    <b className="ml-auto font-semibold text-sz-n-900">
                      답변 대기
                    </b>
                  )}
                </span>
                <span className="block truncate text-[13px] text-sz-n-900">
                  {row.content}
                </span>
              </button>
            ))
          ) : (
            <p className="px-5 text-[13px] leading-5 text-sz-n-600">
              {isLoading ? "불러오는 중" : "지난 문의가 없습니다"}
            </p>
          )}
        </section>
      </SideList>
    </PanelSide>
  );
}

function LinkedWork(props: { inquiry: InquiryDetail }) {
  const { inquiry } = props;
  if (inquiry.sanctionAppeal) return <SanctionInfo userId={inquiry.userId} />;
  if (inquiry.claimId !== null) {
    return (
      <ClaimInfo claimId={inquiry.claimId} disputeAt={inquiry.createdAt} />
    );
  }
  if (inquiry.refundTaskId !== null) {
    return <RefundInfo refundTaskId={inquiry.refundTaskId} />;
  }
  if (inquiry.orderId !== null) return <OrderInfo orderId={inquiry.orderId} />;
  return (
    <PanelSection title="주문">
      <Quiet>연결된 주문이 없습니다</Quiet>
    </PanelSection>
  );
}

function Quiet(props: { children: ReactNode }) {
  return (
    <p className="text-[13px] leading-5 text-sz-n-600">{props.children}</p>
  );
}

function WideLink(props: { to: string; children: ReactNode }) {
  return (
    <Link
      to={props.to}
      target="_blank"
      className={`${PANEL_BTN} mb-1.5 mt-3 w-full`}
    >
      {props.children} ↗
    </Link>
  );
}

function pendingText(isError: boolean) {
  return isError ? "불러오지 못했습니다" : "불러오는 중";
}

function OrderInfo(props: { orderId: number }) {
  const { data: order, isError } = useGetOrderDetail(props.orderId);
  if (!order) {
    return (
      <PanelSection title="주문">
        <Quiet>{pendingText(isError)}</Quiet>
      </PanelSection>
    );
  }
  const paid = order.payment
    ? `${order.payment.amount.toLocaleString()}원`
    : "—";
  const isSplit = order.groups.length > 1;

  return (
    <PanelSection title="주문">
      <KvList>
        <KvRow label="주문번호">
          {order.orderNumber}
          <CopyButton text={order.orderNumber} />
        </KvRow>
        {isSplit && <KvRow label="결제">{paid}</KvRow>}
        {order.groups.map((group) =>
          isSplit ? (
            <KvRow key={group.deliveryGroupId} label={group.brandName}>
              {getItemsText(group)}
              {"\n"}
              <GroupState group={group} />
            </KvRow>
          ) : (
            <GroupRows key={group.deliveryGroupId} group={group} />
          )
        )}
        {!isSplit && <KvRow label="결제">{paid}</KvRow>}
        {order.groups.flatMap((group) =>
          group.activeClaims.map((claim) => (
            <KvRow key={claim.claimId} label="반품·교환">
              {claim.statusLabel} ·{" "}
              <PanelLink to={`/order/claim?claimId=${claim.claimId}`} isNewTab>
                {claim.claimNumber}
              </PanelLink>
            </KvRow>
          ))
        )}
      </KvList>
      <WideLink to={`/order/list?orderId=${order.orderId}`}>
        주문 관리에서 열기
      </WideLink>
    </PanelSection>
  );
}

function getItemsText(group: AdminOrderGroupDetail) {
  return group.items
    .map((item) =>
      [item.productName, item.optionName, `${item.quantity}개`]
        .filter(Boolean)
        .join(" ")
    )
    .join("\n");
}

function ShipDue(props: { group: AdminOrderGroupDetail }) {
  return (
    <DueText dueAt={props.group.shipping.shipDueAt} unit="business" isFull />
  );
}

/** 보내기 전이고 기한이 멈춰 있지 않을 때만 발송 기한을 적는다 */
function hasShipDue(group: AdminOrderGroupDetail) {
  const { shipping } = group;
  return !shipping.shippedAt && !!shipping.shipDueAt && !shipping.shipDuePaused;
}

function GroupState(props: { group: AdminOrderGroupDetail }) {
  const { group } = props;
  const { shipping } = group;
  return (
    <>
      {group.statusLabel}
      {shipping.deliveredAt
        ? ` · ${formatEventTime(shipping.deliveredAt)}`
        : hasShipDue(group) && (
            <>
              {" · 발송 기한 "}
              <ShipDue group={group} />
            </>
          )}
    </>
  );
}

function GroupRows(props: { group: AdminOrderGroupDetail }) {
  const { group } = props;
  const { shipping, purchaseConfirm } = group;
  const confirmDate = purchaseConfirm?.confirmedAt ?? purchaseConfirm?.dueAt;
  return (
    <>
      <KvRow label="상품">{getItemsText(group)}</KvRow>
      <KvRow label="브랜드">{group.brandName}</KvRow>
      <KvRow label="상태">{group.statusLabel}</KvRow>
      {hasShipDue(group) && (
        <KvRow label="발송 기한">
          <ShipDue group={group} />
        </KvRow>
      )}
      {!shipping.deliveredAt && !group.cancel && (
        <KvRow label="송장">
          {shipping.trackingNumber
            ? `${shipping.carrierLabel}\n${shipping.trackingNumber}`
            : "아직 등록되지 않음"}
        </KvRow>
      )}
      {!shipping.deliveredAt && shipping.lastTrackingAt && (
        <KvRow label="마지막 기록">
          {[
            formatEventTime(shipping.lastTrackingAt),
            shipping.lastTrackingLabel,
          ]
            .filter(Boolean)
            .join(" · ")}
        </KvRow>
      )}
      {shipping.deliveredAt && (
        <KvRow label="배송완료">{formatEventTime(shipping.deliveredAt)}</KvRow>
      )}
      {confirmDate && (
        <KvRow
          label={purchaseConfirm?.confirmedAt ? "구매확정" : "자동 구매확정"}
        >
          {formatEventTime(confirmDate).slice(0, -6)}
        </KvRow>
      )}
    </>
  );
}

function ClaimInfo(props: { claimId: number; disputeAt: string }) {
  const { data, isError } = useGetClaimDetail(props.claimId);
  if (!data) {
    return (
      <PanelSection title="반품·교환">
        <Quiet>{pendingText(isError)}</Quiet>
      </PanelSection>
    );
  }
  const { claim } = data;
  const { summary } = claim;
  return (
    <PanelSection title={summary.typeLabel}>
      <KvList>
        <KvRow label="접수번호">
          {summary.claimNumber}
          <CopyButton text={summary.claimNumber} />
        </KvRow>
        <KvRow label="주문번호">
          {claim.orderNumber}
          <CopyButton text={claim.orderNumber} />
        </KvRow>
        <KvRow label="상품">{summary.productLabel}</KvRow>
        <KvRow label="브랜드">{data.brandName}</KvRow>
        <KvRow label="상태">{summary.statusLabel}</KvRow>
        {summary.rejectReasonLabel && (
          <KvRow label="반려 사유">{summary.rejectReasonLabel}</KvRow>
        )}
      </KvList>
    </PanelSection>
  );
}

function SanctionInfo(props: { userId: number }) {
  const { data, isError } = useConsumerDetail(props.userId);
  const sanction = data?.statusCard.sanction;
  return (
    <PanelSection title="이용 정지">
      {!data ? (
        <Quiet>{pendingText(isError)}</Quiet>
      ) : !sanction ? (
        <Quiet>지금은 정지되어 있지 않습니다</Quiet>
      ) : (
        <KvList>
          <KvRow label="사유">{sanction.reasonLabel ?? "—"}</KvRow>
          <KvRow label="기간">
            {formatDateOnly(sanction.suspendedAt)} ~{" "}
            {sanction.term?.endsOn
              ? sanction.term.endsOn.replaceAll("-", ".")
              : "기간 없음"}
          </KvRow>
          {sanction.term?.appealDeadlineAt && (
            <KvRow label="의견 제출 기한">
              {formatDateOnly(sanction.term.appealDeadlineAt)}
            </KvRow>
          )}
        </KvList>
      )}
    </PanelSection>
  );
}

function RefundInfo(props: { refundTaskId: number }) {
  const { data, isError } = useGetRefundDetail(props.refundTaskId);
  return (
    <PanelSection title="환불">
      {!data ? (
        <Quiet>{pendingText(isError)}</Quiet>
      ) : (
        <>
          <KvList>
            <KvRow label="환불번호">
              {data.refundNo}
              <CopyButton text={data.refundNo} />
            </KvRow>
            <KvRow label="주문번호">
              {data.order.orderNumber}
              <CopyButton text={data.order.orderNumber} />
            </KvRow>
            <KvRow label="브랜드">{data.order.brandName}</KvRow>
            <KvRow label="상태">{data.statusLabel}</KvRow>
          </KvList>
          <WideLink to={`/order/refund?sel=${data.refundTaskId}`}>
            환불 관리에서 열기
          </WideLink>
        </>
      )}
    </PanelSection>
  );
}
