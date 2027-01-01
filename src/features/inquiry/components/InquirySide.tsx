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
import {
  useGetClaimDetail,
  useGetClaimSearch,
} from "@/features/claim/hooks/useAdminClaimQueries";
import type { ClaimTab } from "@/features/claim/types";
import { useInquiryRows } from "@/features/inquiry/hooks/useInquiryQueries";
import type { InquiryDetail } from "@/features/inquiry/types/inquiry";
import { useGetOrderDetail } from "@/features/order/hooks/useOrderQueries";
import type { AdminOrderGroupDetail } from "@/features/order/types";
import { itemName } from "@/features/order/utils/format";
import { useRecordMemos } from "@/features/recordMemo/hooks/useRecordMemos";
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
  if (inquiry.sanctionAppeal) return <SanctionInfo inquiry={inquiry} />;
  if (inquiry.claimId !== null) {
    return <ClaimInfo claimId={inquiry.claimId} disputeDueAt={inquiry.dueAt} />;
  }
  if (inquiry.refundTaskId !== null) {
    return <RefundInfo refundTaskId={inquiry.refundTaskId} />;
  }
  if (inquiry.orderId !== null) {
    const { order, claim } = inquiry.linked ?? {};
    // 한 브랜드 주문에서 반품·교환이 진행 중이면 그 건을 보인다. 여러 브랜드면 주문 안에 함께 적는다
    const brands = new Set(order?.lines.map((line) => line.marketId));
    if (claim && brands.size <= 1) return <ClaimInfo claimId={claim.claimId} />;
    return <OrderInfo orderId={inquiry.orderId} />;
  }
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
    <>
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
                <PanelLink to={`/order/claim/${claim.claimId}`} isNewTab>
                  {claim.claimNumber}
                </PanelLink>
              </KvRow>
            ))
          )}
        </KvList>
        <WideLink to={`/order/list/${order.orderId}`}>
          주문 관리에서 열기
        </WideLink>
      </PanelSection>
      <OrderMemo
        groupIds={order.groups.map((group) => group.deliveryGroupId)}
      />
    </>
  );
}

/** 주문에 남긴 운영자 메모 — 쓰는 곳은 주문 관리다 */
function OrderMemo(props: { groupIds: Array<number> }) {
  const memos = useRecordMemos("ORDER", props.groupIds);
  if (memos.length === 0) return null;
  return (
    <div className="-mx-5 mt-1.5 border-t border-sz-n-200 px-5 pt-1">
      <PanelSection title="주문 메모">
        {memos.map((memo) => (
          <div key={memo.memoId} className="mb-2 leading-5 last:mb-0">
            <p className="whitespace-pre-line break-keep text-[13px] text-sz-n-900 [overflow-wrap:anywhere]">
              {memo.content}
            </p>
            <p className="text-[12px] tabular-nums text-sz-n-600">
              {memo.authorName} · {formatEventTime(memo.createdAt)}
            </p>
          </div>
        ))}
      </PanelSection>
    </div>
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
  // 상품을 나눠 보냈으면 송장마다 적는다
  const isSplit = group.shipments.length > 1;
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
      {isSplit &&
        group.shipments.map((row) => (
          <KvRow key={row.shipmentId} label="송장">
            {row.items.map(itemName).join(", ")}
            {`\n${row.carrierLabel} ${row.trackingNumber}\n`}
            {row.deliveredAt
              ? `배송완료 ${formatEventTime(row.deliveredAt)}`
              : row.statusLabel}
          </KvRow>
        ))}
      {!isSplit && !shipping.deliveredAt && !group.cancel && (
        <KvRow label="송장">
          {shipping.trackingNumber
            ? `${shipping.carrierLabel}\n${shipping.trackingNumber}`
            : "아직 등록되지 않음"}
        </KvRow>
      )}
      {!isSplit && !shipping.deliveredAt && shipping.lastTrackingAt && (
        <KvRow label="마지막 기록">
          {[
            formatEventTime(shipping.lastTrackingAt),
            shipping.lastTrackingLabel,
          ]
            .filter(Boolean)
            .join(" · ")}
        </KvRow>
      )}
      {!isSplit && shipping.deliveredAt && (
        <KvRow label="배송완료">{formatEventTime(shipping.deliveredAt)}</KvRow>
      )}
      {confirmDate && (
        <KvRow
          label={purchaseConfirm?.confirmedAt ? "구매확정" : "자동 구매확정"}
        >
          {formatEventTime(confirmDate).slice(0, -6)}
        </KvRow>
      )}
      {shipping.deliveredAt &&
        purchaseConfirm?.dueAt &&
        !purchaseConfirm.confirmedAt &&
        group.activeClaims.length === 0 && (
          <KvRow label="반품·교환">
            {formatEventTime(purchaseConfirm.dueAt).slice(0, -6)}까지 신청
          </KvRow>
        )}
    </>
  );
}

const STAGE_DUE_LABEL: Partial<Record<ClaimTab, string>> = {
  COLLECT_WAIT: "회수 송장 기한",
  INSPECTION: "검수 기한",
  RESHIP: "재발송 기한",
};

/** 반려 이의(`disputeDueAt`)면 판정 기한, 진행 중인 건이면 상태와 그 단계의 기한 */
function ClaimInfo(props: { claimId: number; disputeDueAt?: string }) {
  const { claimId, disputeDueAt } = props;
  const isDispute = disputeDueAt !== undefined;
  const { data, isError } = useGetClaimDetail(claimId);
  // 단계의 기한은 목록에만 있다
  const { data: found } = useGetClaimSearch(
    isDispute ? "" : (data?.claim.summary.claimNumber ?? ""),
    1,
    20
  );
  const stageDueAt = found?.content.find(
    (item) => item.claim.claimId === claimId
  )?.stageDueAt;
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
        {!isDispute && <KvRow label="상태">{summary.statusLabel}</KvRow>}
        {stageDueAt && STAGE_DUE_LABEL[summary.stage] && (
          <KvRow label={STAGE_DUE_LABEL[summary.stage]}>
            <DueText
              dueAt={stageDueAt}
              unit={summary.stage === "COLLECT_WAIT" ? "day" : "business"}
              isFull
            />
          </KvRow>
        )}
        {summary.rejectReasonLabel && (
          <KvRow label="반려 사유">{summary.rejectReasonLabel}</KvRow>
        )}
        {isDispute && (
          <KvRow label="처리 기한">
            <DueText dueAt={disputeDueAt} unit="business" isFull />
          </KvRow>
        )}
      </KvList>
      {!isDispute && (
        <WideLink to={`/order/claim/${claimId}`}>반품·교환에서 열기</WideLink>
      )}
    </PanelSection>
  );
}

function SanctionInfo({ inquiry }: { inquiry: InquiryDetail }) {
  const sanction = inquiry.linked?.sanction;
  return (
    <PanelSection title="이용 정지">
      {!sanction || sanction.releasedAt ? (
        <Quiet>지금은 정지되어 있지 않습니다</Quiet>
      ) : (
        <KvList>
          <KvRow label="사유">{sanction.reasonLabel ?? "—"}</KvRow>
          <KvRow label="기간">
            {formatDateOnly(sanction.suspendedAt)} ~{" "}
            {sanction.endsOn?.replaceAll("-", ".") ?? "기간 없음"}
          </KvRow>
          {sanction.appealDeadlineAt && (
            <KvRow label="의견 제출 기한">
              {formatDateOnly(sanction.appealDeadlineAt)}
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
          <WideLink to={`/order/refund/${data.refundTaskId}`}>
            환불 관리에서 열기
          </WideLink>
        </>
      )}
    </PanelSection>
  );
}
