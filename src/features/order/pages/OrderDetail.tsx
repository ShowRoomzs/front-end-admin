import { EMPTY_SHIPMENT } from "@/features/order/constants/shipment";
import { objectParticle } from "@/common/utils/particle";
import { DetailTitleBar } from "@/common/components/Panel/PageTitleBar";
import {
  DialogHint,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import { ActionDialog } from "@/common/components/Dialog/ActionDialog";
import { HistorySection } from "@/common/components/Panel/HistorySection";
import {
  KvList,
  KvRow,
  PanelActions,
  PanelSection,
  PanelSide,
  PanelSideBody,
} from "@/common/components/Panel/PanelSide";
import {
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import {
  DetailBody,
  OperatorAction,
  PanelLink,
  StepTrail,
} from "@/common/components/Panel/StatusBlocks";
import toast from "@/common/lib/toast";
import { CancelDialog } from "@/features/order/components/dialogs/CancelDialog";
import { DefectReturnDialog } from "@/features/order/components/dialogs/DefectReturnDialog";
import { DeliveredAtDialog } from "@/features/order/components/dialogs/DeliveredAtDialog";
import { RefundDialog } from "@/features/order/components/dialogs/RefundDialog";
import { RefundFields } from "@/features/order/components/dialogs/RefundFields";
import {
  OrderInquiries,
  RecipientAndPayment,
} from "@/features/order/components/detail/OrderCustomerSections";
import { OrderGroupSection } from "@/features/order/components/detail/OrderGroupSection";
import { OrderNow } from "@/features/order/components/detail/OrderNow";
import { ExchangeFeeRow } from "@/features/order/components/detail/ActiveClaimRows";
import { ShipmentForm } from "@/features/order/components/detail/ShipmentForm";
import {
  DetailPlaceholder,
  DialogLead,
  Note,
  NumberMeta,
} from "@/features/order/components/shared/detailParts";
import {
  ORDER_LIST_PATH,
  settlementPath,
} from "@/features/order/constants/params";
import { ORDER_QUERY_KEYS } from "@/features/order/constants/queryKeys";
import { useNextOrderTask } from "@/features/order/hooks/useNextOrderTask";
import {
  firstMessage,
  useOrderInquiries,
} from "@/features/order/hooks/useOrderInquiries";
import {
  useApproveCancelRequest,
  useCancelGroup,
  useEnqueueRefund,
  useRegisterShipment,
} from "@/features/order/hooks/useOrderMutations";
import { useGetOrderDetail } from "@/features/order/hooks/useOrderQueries";
import { useOrderTasks } from "@/features/order/hooks/useOrderTasks";
import type {
  AdminOrderDetail,
  AdminOrderGroupDetail,
  CancelCommand,
} from "@/features/order/types";
import { getOrderErrorMessage } from "@/features/order/utils/apiError";
import {
  formatMonthDay,
  formatWon,
  toEventTime,
} from "@/features/order/utils/format";
import { orderHistory } from "@/features/order/utils/history";
import {
  toRefundRequest,
  type RefundDraft,
} from "@/features/order/utils/refund";
import { rememberOrder } from "@/features/order/utils/recentOrders";
import { getShipItems, toParcels } from "@/features/order/utils/shipItems";
import {
  cancelRefundAmount,
  cancelRequestAmount,
  groupTaskKind,
  itemsAmount,
  orderSteps,
} from "@/features/order/utils/view";
import { RecordMemoSection } from "@/features/recordMemo/components/RecordMemoSection";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

const NOTE_MAX = 500;
/** 처리 여러 줄을 한 상자에 선으로 나눠 담는다 */
const ACTION_LIST =
  "mt-1.5 overflow-hidden rounded-[8px] border border-sz-n-300 [&>button]:mt-0 [&>button]:rounded-none [&>button]:border-0 [&>button+button]:border-t";

type ModalKind = "cancel" | "approve" | "refund" | "deliveredAt" | "defect";
interface OpenModal {
  kind: ModalKind;
  group: AdminOrderGroupDetail;
}

/** 그 상태에서 할 수 있는 처리 — 서버가 허용한 것만 */
function operatorActions(group: AdminOrderGroupDetail) {
  const { actions, status } = group;
  return [
    // 구매확정 전에는 소비자가 앱에서 직접 신청한다
    actions.canOpenDefectClaim &&
      status === "CONFIRMED" && {
        kind: "defect" as const,
        label: "하자 반품 접수",
        note: "상품 하자가 확인됐을 때",
      },
    actions.canCorrectDeliveredAt && {
      kind: "deliveredAt" as const,
      label: "배송완료일 수정",
      note: "실제 받은 날이 다를 때",
    },
    actions.canEnqueueRefund && {
      kind: "refund" as const,
      label: "운영자 환불",
      note: "리콜이거나 상품을 받지 못했을 때",
    },
    // 처리할 일이면 아래 버튼 줄에 있다
    actions.canCancel &&
      groupTaskKind(group) !== "SHIPMENT" && {
        kind: "cancel" as const,
        label: "운영자 취소",
        note: "브랜드가 보낼 수 없을 때",
      },
  ].filter((action) => !!action);
}

/** 소비자가 재발송 · 환불을 아직 고르지 않았는지 */
const isChoiceLeft = (choice: AdminOrderGroupDetail["stallChoice"]) =>
  choice !== null && choice.state !== "CHOSEN";

/** 「정산」의 구매확정 줄 */
function confirmText(group: AdminOrderGroupDetail) {
  const { purchaseConfirm, status, stallChoice, history } = group;
  if (purchaseConfirm?.confirmedAt) {
    const isAuto = history.some((event) => /^구매확정.*자동/.test(event.label));
    return `${formatMonthDay(purchaseConfirm.confirmedAt)}${isAuto ? " · 자동" : ""}`;
  }
  if (purchaseConfirm?.paused) {
    return `멈춤 · 남은 ${purchaseConfirm.remainingDays ?? 0}일`;
  }
  if (purchaseConfirm?.dueAt) {
    const date = formatMonthDay(purchaseConfirm.dueAt);
    return isChoiceLeft(stallChoice)
      ? `고르지 않으면 ${date}`
      : `${date} 예정`;
  }
  return status === "RETURNING" ? "아직 정해지지 않음" : "배송완료 뒤 7일";
}

/** 배송완료를 확인하지 못한 주문의 기준 — 「송장 등록 09.09 + 28일」. 소비자가 고를 수 있는 주문에만 적는다 */
function confirmBasis(group: AdminOrderGroupDetail) {
  const { purchaseConfirm, shipping, stallChoice } = group;
  if (
    !isChoiceLeft(stallChoice) ||
    !purchaseConfirm?.dueAt ||
    purchaseConfirm.basis !== "SHIPPED" ||
    !shipping.shippedAt
  ) {
    return null;
  }
  const days = toEventTime(purchaseConfirm.dueAt).diff(
    toEventTime(shipping.shippedAt),
    "day"
  );
  return `송장 등록 ${formatMonthDay(shipping.shippedAt)} + ${days}일`;
}

/** 브랜드마다 적을 것이 같으면 한 번만 적는다 */
function isSameSettlement(groups: Array<AdminOrderGroupDetail>) {
  const [first] = groups;
  return groups.every(
    (group) =>
      !group.settlement &&
      group.status !== "CANCELLED" &&
      (group.status === "CONFIRMED") === (first.status === "CONFIRMED") &&
      confirmText(group) === confirmText(first)
  );
}

function SettlementRows(props: {
  detail: AdminOrderDetail;
  group: AdminOrderGroupDetail;
  /** 소비자가 환불을 골랐는데 브랜드가 하지 않은 일 */
  isRefundDue: boolean;
}) {
  const { settlement, status, actions } = props.group;
  const isCancelled = status === "CANCELLED";
  const basis = confirmBasis(props.group);
  if (props.isRefundDue && !settlement) {
    return (
      <KvList labelWidth={116}>
        <KvRow label="정산">환불하면 들어가지 않음</KvRow>
      </KvList>
    );
  }
  return (
    <KvList labelWidth={116}>
      {!isCancelled && (
        <KvRow label="구매확정">
          {confirmText(props.group)}
          {basis && <Note>{basis}</Note>}
        </KvRow>
      )}
      <KvRow label="정산">
        {settlement ? (
          <>
            <PanelLink to={settlementPath(settlement.settlementId)}>
              {settlement.settlementNumber}
            </PanelLink>{" "}
            ·{" "}
            {settlement.confirmedAt
              ? `확정 ${formatMonthDay(settlement.confirmedAt)}`
              : settlement.statusLabel}
          </>
        ) : isCancelled ? (
          "들어가지 않음"
        ) : status === "CONFIRMED" ? (
          "공구의 주문이 모두 완료되면 들어감"
        ) : (
          "아직 들어가지 않음"
        )}
      </KvRow>
      <ExchangeFeeRow detail={props.detail} group={props.group} />
      {settlement?.clawbacks.map((row) => (
        <KvRow key={row.clawbackNumber} label="다음 정산 차감">
          {formatWon(row.amount)} · {row.statusLabel}
        </KvRow>
      ))}
      {settlement?.confirmedAt && actions.canEnqueueRefund && (
        <KvRow label="환불하면">브랜드의 다음 정산에서 차감</KvRow>
      )}
    </KvList>
  );
}

/** 소비자가 고른 재발송 · 환불을 브랜드가 기한 안에 하지 않은 일 */
function useStallTask(detail: AdminOrderDetail) {
  const { data: tasks } = useOrderTasks();
  return tasks?.find(
    (task) =>
      task.kind === "STALL_CHOICE_OVERDUE" && task.orderId === detail.orderId
  );
}

function OrderSide(props: {
  detail: AdminOrderDetail;
  onOpen: (modal: OpenModal) => void;
  cancelNote: string;
  onChangeCancelNote: (note: string) => void;
}) {
  const { detail, onOpen, cancelNote, onChangeCancelNote } = props;
  const [shipment, setShipment] = useState(EMPTY_SHIPMENT);
  const [error, setError] = useState<string | null>(null);
  /** 이 화면에서 송장을 붙인 상품 — 송장이 여러 장일 때 중간에 실패하면 남은 것만 다시 보낸다 */
  const [sentNos, setSentNos] = useState<Array<number>>([]);
  const registerShipment = useRegisterShipment();
  const openNext = useNextOrderTask();
  const isMulti = detail.groups.length > 1;
  // 두 브랜드가 모두 늦었으면 하나씩 처리한다
  const task = detail.groups.find((group) => groupTaskKind(group) !== null);
  const kind = task && groupTaskKind(task);
  const stallTask = useStallTask(detail);
  const stallGroup = detail.groups.find(
    (group) => group.deliveryGroupId === stallTask?.deliveryGroupId
  );
  // 처리할 일이 환불이면 창을 열지 않고 오른쪽 칸에서 바로 적는다
  const refundGroup =
    !task && stallGroup?.actions.canEnqueueRefund ? stallGroup : undefined;
  const refundLimit = detail.payment?.operatorRefundableAmount ?? 0;
  const [refundEdit, setRefundEdit] = useState<RefundDraft | null>(null);
  const refundDraft: RefundDraft = refundEdit ?? {
    reason: "NOT_RECEIVED",
    amount: refundGroup
      ? Math.min(
          refundLimit,
          itemsAmount(refundGroup) + (refundGroup.deliveryFee ?? 0)
        )
      : 0,
    note: "",
    carrierCheck: "",
  };
  const refundBody = toRefundRequest(
    refundDraft,
    `소비자 선택 ${stallTask?.stallChoiceLabel ?? "처리"} · 브랜드 처리 기한 지남`
  );
  const enqueueRefund = useEnqueueRefund();
  const rows = detail.groups.flatMap((group) =>
    operatorActions(group)
      .filter((action) => action.kind !== "refund" || group !== refundGroup)
      .map((action) => ({ ...action, group }))
  );
  const requestAmount = task && cancelRequestAmount(detail, task);
  const shipItems = task ? getShipItems(task, sentNos) : [];
  const parcels = toParcels(shipItems, shipment, shipment.lines);
  // 아직 보내지 않은 상품은 비워 두고, 적은 것만 먼저 등록할 수 있다
  const filled = parcels.filter((row) => row.carrier || row.trackingNumber);
  const filledCount = filled.flatMap((row) => row.itemNos ?? []).length;
  const isPartOnly = filled.length < parcels.length;

  const handleRegister = async () => {
    if (!task) return;
    setError(null);
    const sent = [...sentNos];
    let isPartial = false;
    try {
      // 마지막 송장이 들어가야 배송중으로 바뀌므로 하나씩 보낸다
      for (const { carrier, trackingNumber, itemNos } of filled) {
        if (!carrier) return;
        await registerShipment.mutateAsync({
          orderId: detail.orderId,
          deliveryGroupId: task.deliveryGroupId,
          body: {
            carrier,
            trackingNumber,
            note: shipment.note.trim(),
            itemNos: parcels.length > 1 ? itemNos : undefined,
          },
        });
        sent.push(...(itemNos ?? []));
        isPartial = true;
      }
      toast.success(`${detail.orderNumber}의 송장을 등록했습니다.`);
      setShipment(EMPTY_SHIPMENT);
      if (isPartOnly) {
        // 남은 상품이 있어 이 주문에 머문다
        setSentNos(sent);
        return;
      }
      setSentNos([]);
      openNext(task.deliveryGroupId);
    } catch (reason) {
      const message =
        getOrderErrorMessage(reason) ??
        "등록하지 못했습니다. 잠시 뒤 다시 시도해 주세요";
      setError(message);
      if (!isPartial) return;
      // 들어간 상품은 빼고 남은 상품의 칸만 그대로 둔다
      setSentNos(sent);
      const left = parcels.flatMap((parcel) =>
        (parcel.itemNos ?? [])
          .filter((no) => !sent.includes(no))
          .map((no) => ({ ...parcel, no }))
      );
      const [first, ...rest] = left;
      setShipment({
        ...shipment,
        carrier: first.carrier,
        trackingNumber: first.trackingNumber,
        lines: Object.fromEntries(
          rest.map(({ no, carrier, trackingNumber }) => [
            no,
            { isSame: false, carrier, trackingNumber },
          ])
        ),
      });
    }
  };

  const handleRefund = async () => {
    if (!refundGroup || !refundBody) return;
    try {
      await enqueueRefund.mutateAsync({
        orderId: detail.orderId,
        deliveryGroupId: refundGroup.deliveryGroupId,
        body: refundBody,
      });
      toast.success(
        `${formatWon(refundBody.amount)}을 환불 대기에 넣었습니다.`
      );
      openNext(refundGroup.deliveryGroupId);
    } catch {
      // 공용 알림이 이유를 띄운다. 쓴 글은 그대로 둔다
    }
  };

  return (
    <PanelSide>
      <PanelSideBody>
        <OrderNow detail={detail} stallTask={stallTask} />
        {task && kind === "SHIPMENT" && (
          <ShipmentForm
            brandName={isMulti ? task.brandName : undefined}
            items={shipItems}
            draft={shipment}
            error={error}
            onChange={(draft) => {
              setShipment(draft);
              setError(null);
            }}
          />
        )}
        {task && kind === "CANCEL_REQUEST" && (
          <PanelSection
            title="확인 내용"
            note={isMulti ? task.brandName : undefined}
          >
            <div>
              <label htmlFor="cancel-note" className="sr-only">
                확인 내용
              </label>
              <DialogTextarea
                id="cancel-note"
                value={cancelNote}
                onChange={onChangeCancelNote}
                placeholder={`브랜드에 확인한 내용을 적어 주세요. 예: ${dayjs().format("MM.DD")} 14:10 담당자와 통화, 아직 포장 전`}
                maxLength={NOTE_MAX}
              />
              <DialogHint>브랜드가 이미 보냈으면 승인하지 않습니다.</DialogHint>
            </div>
          </PanelSection>
        )}
        {refundGroup && (
          <PanelSection
            title="운영자 환불"
            note={isMulti ? refundGroup.brandName : undefined}
          >
            <div className="[&>label:first-child]:mt-0">
              <RefundFields
                draft={refundDraft}
                limit={refundLimit}
                onChange={setRefundEdit}
                carrierPlaceholder={`예: ${refundGroup.shipping.carrierLabel ?? "택배사"}에 ${dayjs().format("MM.DD")} 11:10 전화로 확인, 마지막 기록 뒤로 움직임이 없음`}
                isNoteHiddenWhenMissed
              />
              <DialogHint>
                브랜드가 이미 다시 보냈거나 환불했으면 하지 않습니다.
              </DialogHint>
            </div>
          </PanelSection>
        )}
        {rows.length > 0 && (
          <PanelSection title="운영자 처리">
            <div className={ACTION_LIST}>
              {rows.map(({ kind: action, label, note, group }) => (
                <OperatorAction
                  key={`${action}-${group.deliveryGroupId}`}
                  label={label}
                  note={isMulti ? `${group.brandName} · ${note}` : note}
                  onClick={() => onOpen({ kind: action, group })}
                />
              ))}
            </div>
          </PanelSection>
        )}
        <RecordMemoSection
          type="ORDER"
          targetIds={detail.groups.map((group) => group.deliveryGroupId)}
          listKeys={[ORDER_QUERY_KEYS.TASKS]}
        />
        <PanelSection title="정산">
          {(isSameSettlement(detail.groups)
            ? detail.groups.slice(0, 1)
            : detail.groups
          ).map((group) => (
            <div key={group.deliveryGroupId} className="mb-2 last:mb-0">
              {isMulti && !isSameSettlement(detail.groups) && (
                <p className="text-[13px] font-medium leading-6">
                  {group.brandName}
                </p>
              )}
              <SettlementRows
                detail={detail}
                group={group}
                isRefundDue={
                  group === stallGroup && group.stallChoice?.choice === "REFUND"
                }
              />
            </div>
          ))}
        </PanelSection>
        <HistorySection items={orderHistory(detail)} />
      </PanelSideBody>
      {task && kind === "SHIPMENT" && (
        <PanelActions>
          {task.actions.canCancel && (
            <button
              type="button"
              className={PANEL_BTN}
              onClick={() => onOpen({ kind: "cancel", group: task })}
            >
              운영자 취소
            </button>
          )}
          <button
            type="button"
            className={PANEL_BTN_PRIMARY}
            disabled={
              filled.length === 0 ||
              filled.some((row) => !row.carrier || !row.trackingNumber) ||
              shipment.note.trim() === "" ||
              registerShipment.isPending
            }
            onClick={handleRegister}
          >
            {isPartOnly && filledCount > 0 && `${filledCount}개 상품 `}송장 대행
            등록
          </button>
        </PanelActions>
      )}
      {refundGroup && (
        <PanelActions note="환불 관리에서 실행">
          <button
            type="button"
            className={PANEL_BTN_PRIMARY}
            disabled={!refundBody || enqueueRefund.isPending}
            onClick={handleRefund}
          >
            환불 대기에 넣기
          </button>
        </PanelActions>
      )}
      {task && kind === "CANCEL_REQUEST" && (
        <PanelActions
          note={
            requestAmount != null
              ? `${formatWon(requestAmount)} 바로 환불`
              : "PG가 바로 환불"
          }
        >
          <button
            type="button"
            className={PANEL_BTN_PRIMARY}
            disabled={cancelNote.trim() === ""}
            onClick={() => onOpen({ kind: "approve", group: task })}
          >
            취소 요청 승인
          </button>
        </PanelActions>
      )}
    </PanelSide>
  );
}

/** 주문 상세(시안 06a B) — 왼쪽 주문 내용, 오른쪽 지금 상황과 처리 */
export default function OrderDetail() {
  const orderId = Number(useParams().orderId);
  const { data: detail, isError, refetch } = useGetOrderDetail(orderId);
  const [modal, setModal] = useState<OpenModal | null>(null);
  // 증빙으로 쓸 문의 사진 — 문의를 열면 조회 기록이 남아 반품을 접수할 때만 받는다
  const inquiries = useOrderInquiries(
    modal?.kind === "defect" ? (detail?.inquiries ?? []) : []
  );
  const [cancelNote, setCancelNote] = useState("");
  const cancelGroup = useCancelGroup();
  const approveRequest = useApproveCancelRequest();
  const openNext = useNextOrderTask();

  const orderNumber = detail?.orderNumber;
  useEffect(() => {
    if (orderNumber) rememberOrder({ orderId, orderNumber });
  }, [orderId, orderNumber]);
  // 다음 할 일로 넘어가면 앞 주문에 적던 것을 비운다
  const [shownId, setShownId] = useState(orderId);
  if (shownId !== orderId) {
    setShownId(orderId);
    setModal(null);
    setCancelNote("");
  }

  if (!detail) {
    return (
      <DetailPlaceholder
        title="주문"
        listPath={ORDER_LIST_PATH}
        backLabel="주문 목록으로"
        isError={isError}
        onRetry={refetch}
      />
    );
  }

  const [first] = detail.groups;
  const refundAmount = cancelRefundAmount(detail);
  const refundText = (amount: number | null) =>
    amount === null ? "취소한 금액" : formatWon(amount);
  const close = () => setModal(null);

  const handleCancel = async (
    group: AdminOrderGroupDetail,
    body: CancelCommand
  ) => {
    const wasTask = groupTaskKind(group) !== null;
    try {
      await cancelGroup.mutateAsync({
        orderId,
        deliveryGroupId: group.deliveryGroupId,
        body,
      });
      toast.success(
        `${detail.orderNumber}${objectParticle(detail.orderNumber)} 취소했습니다.`
      );
      close();
      if (wasTask) openNext(group.deliveryGroupId);
    } catch {
      // 공용 알림이 이유를 띄운다. 창과 쓰던 글은 그대로 둔다
    }
  };

  const handleApprove = async (group: AdminOrderGroupDetail) => {
    if (!group.cancelRequest) return;
    try {
      await approveRequest.mutateAsync({
        orderId,
        cancelRequestId: group.cancelRequest.cancelRequestId,
        body: { brandConfirmNote: cancelNote.trim() },
      });
      toast.success(`${detail.orderNumber}의 취소 요청을 승인했습니다.`);
      setCancelNote("");
      close();
      openNext(group.deliveryGroupId);
    } catch {
      // 공용 알림이 이유를 띄운다
    }
  };

  return (
    <>
      <DetailTitleBar
        title={detail.orderNumber}
        listPath={ORDER_LIST_PATH}
        backLabel="주문 목록으로"
        meta={<NumberMeta number={detail.orderNumber} />}
      >
        {detail.groups.length === 1 && <StepTrail {...orderSteps(first)} />}
      </DetailTitleBar>
      <SplitPanel key={detail.orderId} layout="detail">
        <PanelMain>
          <DetailBody>
            {detail.groups.map((group) => (
              <OrderGroupSection
                key={group.deliveryGroupId}
                detail={detail}
                group={group}
              />
            ))}
            <RecipientAndPayment detail={detail} />
            <OrderInquiries detail={detail} />
          </DetailBody>
        </PanelMain>
        <OrderSide
          detail={detail}
          onOpen={setModal}
          cancelNote={cancelNote}
          onChangeCancelNote={setCancelNote}
        />
      </SplitPanel>

      {modal?.kind === "cancel" && (
        <CancelDialog
          lead={
            <>
              <b>{detail.orderNumber}</b>의 <b>{modal.group.brandName}</b>{" "}
              상품을 취소합니다. 이 브랜드의 상품 전체가 취소되고 재고가
              돌아오며,{" "}
              <b>
                {refundText(
                  refundAmount ??
                    (detail.groups.length === 1
                      ? itemsAmount(modal.group)
                      : null)
                )}
              </b>
              을 PG가 바로 환불합니다. 되돌릴 수 없습니다.
            </>
          }
          hasAllReasons={modal.group.actions.canRegisterShipment}
          isSubmitting={cancelGroup.isPending}
          onClose={close}
          onConfirm={(body) => handleCancel(modal.group, body)}
        />
      )}
      {modal?.kind === "approve" && (
        <ActionDialog
          title="취소 요청 승인"
          confirmLabel="취소 요청 승인"
          isSubmitting={approveRequest.isPending}
          onClose={() => !approveRequest.isPending && close()}
          onConfirm={() => handleApprove(modal.group)}
        >
          <DialogLead>
            <b>{detail.orderNumber}</b>의 취소 요청을 승인합니다.{" "}
            <b>{refundText(cancelRequestAmount(detail, modal.group))}</b>을 PG가
            바로 환불하고 소비자와 브랜드에 알림이 갑니다. 되돌릴 수 없습니다.
          </DialogLead>
        </ActionDialog>
      )}
      {modal?.kind === "refund" && (
        <RefundDialog detail={detail} group={modal.group} onClose={close} />
      )}
      {modal?.kind === "deliveredAt" && (
        <DeliveredAtDialog
          detail={detail}
          group={modal.group}
          onClose={close}
        />
      )}
      {modal?.kind === "defect" && (
        <DefectReturnDialog
          detail={detail}
          group={modal.group}
          inquiryPhotos={[...inquiries.values()].flatMap(
            (inquiry) => firstMessage(inquiry)?.imageUrls ?? []
          )}
          onClose={close}
        />
      )}
    </>
  );
}
