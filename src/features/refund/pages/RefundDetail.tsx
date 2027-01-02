import { ActionDialog } from "@/common/components/Dialog/ActionDialog";
import { HistorySection } from "@/common/components/Panel/HistorySection";
import { DetailTitleBar } from "@/common/components/Panel/PageTitleBar";
import {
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
  OperatorAction,
  StepTrail,
} from "@/common/components/Panel/StatusBlocks";
import { useGetClaimDetail } from "@/features/claim/hooks/useAdminClaimQueries";
import { useGetAdminSettlementDetail } from "@/features/settlement/hooks/useAdminSettlement";
import {
  DetailPlaceholder,
  DialogLead,
  NumberMeta,
} from "@/features/order/components/shared/detailParts";
import { useGetOrderDetail } from "@/features/order/hooks/useOrderQueries";
import type { AdminOrderDetail } from "@/features/order/types";
import { formatWon } from "@/features/order/utils/format";
import { RecordMemoSection } from "@/features/recordMemo/components/RecordMemoSection";
import { RefundMain } from "@/features/refund/components/detail/RefundMain";
import { RefundNow } from "@/features/refund/components/detail/RefundNow";
import { RefundSettlement } from "@/features/refund/components/detail/RefundSettlement";
import { TransferForm } from "@/features/refund/components/detail/TransferForm";
import {
  AccountRequestDialog,
  ManualCompleteDialog,
  VoidDialog,
} from "@/features/refund/components/dialogs/RefundDialogs";
import { REFUND_LIST_PATH } from "@/features/refund/constants/params";
import { REFUND_QUERY_KEYS } from "@/features/refund/constants/queryKeys";
import {
  useBanks,
  useCompleteTransfer,
  useExecuteRefund,
  useGetRefundDetail,
  useManualComplete,
  useRequestAccount,
  useVoidRefund,
} from "@/features/refund/hooks/useAdminRefund";
import { useNextRefundTask } from "@/features/refund/hooks/useRefundTasks";
import type {
  RefundDetail as RefundDetailData,
  RefundTransfer,
  TransferDraft,
} from "@/features/refund/types";
import {
  refundHistory,
  refundReason,
  isAccountWaiting,
  refundSteps,
} from "@/features/refund/utils/view";
import { useState } from "react";
import { useParams } from "react-router-dom";

/** 소비자가 저장한 계좌가 있으면 그 값으로 시작한다 */
const initialTransfer = (transfer: RefundTransfer | null): TransferDraft => ({
  bankCode: transfer?.suggestedAccount?.bankCode ?? "",
  accountNumber: transfer?.suggestedAccount?.accountNumber ?? "",
  holderName: transfer?.suggestedAccount?.holderName ?? "",
  isSent: false,
});

type ModalKind = "execute" | "transfer" | "void" | "manual" | "account";

/** 송금 완료 처리 확인(M5) */
function TransferDialog(props: {
  refundNo: string;
  amount: number;
  draft: TransferDraft;
  transfer: RefundTransfer;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const {
    refundNo,
    amount,
    draft,
    transfer,
    isSubmitting,
    onClose,
    onConfirm,
  } = props;
  const { data: banks } = useBanks(true);
  const saved = transfer.suggestedAccount;
  const bankName =
    banks?.find((bank) => bank.code === draft.bankCode)?.name ??
    (saved?.bankCode === draft.bankCode ? saved.bankName : null) ??
    draft.bankCode;
  return (
    <ActionDialog
      title="송금 완료 처리"
      confirmLabel="송금 완료 처리"
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={onConfirm}
    >
      <DialogLead>
        <b>{refundNo}</b> {draft.holderName.trim()} · {bankName} 계좌로{" "}
        <b>{formatWon(amount)}</b>을 보낸 것으로 적습니다. 소비자에게 알림이
        갑니다. 되돌릴 수 없습니다.
      </DialogLead>
    </ActionDialog>
  );
}

function RefundContent(props: {
  detail: RefundDetailData;
  order: AdminOrderDetail | undefined;
}) {
  const { detail, order } = props;
  const { refundTaskId, refundNo, target, transfer, status } = detail;
  const [modal, setModal] = useState<ModalKind | null>(null);
  const [draft, setDraft] = useState(() => initialTransfer(transfer));
  const openNext = useNextRefundTask();
  const execute = useExecuteRefund();
  const completeTransfer = useCompleteTransfer();
  const voidRefund = useVoidRefund();
  const manualComplete = useManualComplete();
  const requestAccount = useRequestAccount();
  const isPending = [
    execute,
    completeTransfer,
    voidRefund,
    manualComplete,
    requestAccount,
  ].some((mutation) => mutation.isPending);

  const group = order?.groups.find(
    (item) => item.deliveryGroupId === detail.order.deliveryGroupId
  );
  const { data: claim } = useGetClaimDetail(detail.source.claimId);
  // 정산을 지급한 날은 정산 상세에만 있다
  const { data: settlement } = useGetAdminSettlementDetail(
    group?.settlement?.settlementId ?? 0
  );
  const settledAt =
    settlement?.status === "PAID" ? settlement.rail.paidAt : null;
  const amount =
    target?.amount ??
    group?.refunds.find((item) => item.refundTaskId === refundTaskId)?.amount ??
    null;
  // 소비자가 계좌를 등록하기 전에는 보낼 곳이 없다
  const canTransfer = !!transfer?.transferable && !isAccountWaiting(detail);
  const isRetry = status === "FAILED";
  const executeLabel =
    amount !== null &&
    `${formatWon(amount)} ${isRetry ? "다시 보내기" : "환불하기"}`;
  const close = () => !isPending && setModal(null);
  const id = { refundTaskId, refundNo };

  /** 끝난 일이면 다음 할 일로, 실패했으면 이 화면에 남는다 */
  const run = async (action: () => Promise<boolean>) => {
    try {
      const isDone = await action();
      setModal(null);
      if (isDone) openNext(refundTaskId);
    } catch {
      // 공용 알림이 이유를 띄운다. 창과 쓰던 글은 그대로 둔다
    }
  };
  const handleExecute = () =>
    run(async () => {
      const { outcome } = await execute.mutateAsync(id);
      return outcome === "DONE" || outcome === "UNKNOWN";
    });
  const handleTransfer = () =>
    run(async () => {
      await completeTransfer.mutateAsync({
        ...id,
        body: {
          bankCode: draft.bankCode,
          accountNumber: draft.accountNumber.trim(),
          holderName: draft.holderName.trim(),
          transferConfirmed: true,
        },
      });
      return true;
    });

  return (
    <>
      <SplitPanel layout="detail">
        <PanelMain>
          <RefundMain detail={detail} order={order} amount={amount} />
        </PanelMain>
        <PanelSide>
          <PanelSideBody>
            <RefundNow detail={detail} />
            {canTransfer && (
              <TransferForm
                transfer={transfer}
                amount={amount}
                consumerName={order?.consumer.name ?? undefined}
                draft={draft}
                onChange={setDraft}
              />
            )}
            {(detail.manuallyCompletable || canTransfer) && (
              <PanelSection title="운영자 처리">
                {detail.manuallyCompletable && (
                  <OperatorAction
                    label="환불 완료 처리"
                    note="PG에서 직접 환불했을 때"
                    onClick={() => setModal("manual")}
                  />
                )}
                {canTransfer && (
                  <OperatorAction
                    label="계좌 다시 요청"
                    note="예금주가 소비자와 다를 때"
                    onClick={() => setModal("account")}
                  />
                )}
              </PanelSection>
            )}
            <RecordMemoSection
              type="REFUND"
              targetIds={[refundTaskId]}
              listKeys={[REFUND_QUERY_KEYS.LIST]}
            />
            <RefundSettlement
              detail={detail}
              group={group}
              settledAt={settledAt}
            />
            <HistorySection
              items={refundHistory(detail, { order, group, claim, settledAt })}
            />
          </PanelSideBody>
          {(detail.executable || detail.voidable || canTransfer) && (
            <PanelActions>
              {detail.voidable && (
                <button
                  type="button"
                  className={PANEL_BTN}
                  onClick={() => setModal("void")}
                >
                  환불 거절
                </button>
              )}
              {detail.executable && executeLabel && (
                <button
                  type="button"
                  className={PANEL_BTN_PRIMARY}
                  onClick={() => setModal("execute")}
                >
                  {executeLabel}
                </button>
              )}
              {canTransfer && (
                <button
                  type="button"
                  className={PANEL_BTN_PRIMARY}
                  disabled={
                    !draft.bankCode ||
                    !draft.accountNumber.trim() ||
                    !draft.holderName.trim() ||
                    !draft.isSent ||
                    amount === null
                  }
                  onClick={() => setModal("transfer")}
                >
                  송금 완료 처리
                </button>
              )}
            </PanelActions>
          )}
        </PanelSide>
      </SplitPanel>

      {modal === "execute" && target && executeLabel && (
        <ActionDialog
          title={isRetry ? "다시 보내기" : "환불하기"}
          confirmLabel={executeLabel}
          isSubmitting={isPending}
          onClose={close}
          onConfirm={handleExecute}
        >
          <DialogLead>
            <b>{refundNo}</b> {order && `${order.consumer.name} `}소비자에게{" "}
            <b>{formatWon(target.amount)}</b>을 환불합니다.{" "}
            <b>{target.methodLabel}</b> 결제를 취소하며, 되돌릴 수 없습니다.
            환불되면 소비자와 브랜드에 알림이 갑니다.
          </DialogLead>
        </ActionDialog>
      )}
      {modal === "transfer" && transfer && amount !== null && (
        <TransferDialog
          refundNo={refundNo}
          amount={amount}
          draft={draft}
          transfer={transfer}
          isSubmitting={isPending}
          onClose={close}
          onConfirm={handleTransfer}
        />
      )}
      {modal === "void" && (
        <VoidDialog
          refundNo={refundNo}
          isSubmitting={isPending}
          onClose={close}
          onConfirm={(reason) =>
            run(async () => {
              await voidRefund.mutateAsync({ ...id, reason });
              return true;
            })
          }
        />
      )}
      {modal === "account" && (
        <AccountRequestDialog
          refundNo={refundNo}
          isSubmitting={isPending}
          onClose={close}
          onConfirm={(reason) =>
            run(async () => {
              await requestAccount.mutateAsync({ ...id, reason });
              return true;
            })
          }
        />
      )}
      {modal === "manual" && (
        <ManualCompleteDialog
          refundNo={refundNo}
          isSubmitting={isPending}
          onClose={close}
          onConfirm={(body) =>
            run(async () => {
              await manualComplete.mutateAsync({ ...id, body });
              return true;
            })
          }
        />
      )}
    </>
  );
}

/** 환불 상세(시안 06c B) — 왼쪽 왜 · 얼마를 · 어디로, 오른쪽 지금 상황과 처리 */
export default function RefundDetail() {
  const refundTaskId = Number(useParams().refundTaskId);
  const { data: detail, isError, refetch } = useGetRefundDetail(refundTaskId);
  const { data: order } = useGetOrderDetail(detail?.order.orderId ?? null);
  const { data: claim } = useGetClaimDetail(detail?.source.claimId ?? null);

  if (!detail) {
    return (
      <DetailPlaceholder
        title="환불"
        listPath={REFUND_LIST_PATH}
        backLabel="환불 목록으로"
        isError={isError}
        onRetry={refetch}
      />
    );
  }
  return (
    <>
      <DetailTitleBar
        title={detail.refundNo}
        listPath={REFUND_LIST_PATH}
        backLabel="환불 목록으로"
        meta={
          <NumberMeta
            number={detail.refundNo}
            note={refundReason(detail, claim)}
          />
        }
      >
        <StepTrail {...refundSteps(detail)} />
      </DetailTitleBar>
      {/* 다음 할 일로 넘어가면 적던 계좌를 비운다 */}
      <RefundContent key={refundTaskId} detail={detail} order={order} />
    </>
  );
}
