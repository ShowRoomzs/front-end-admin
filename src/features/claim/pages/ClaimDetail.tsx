import { objectParticle } from "@/common/utils/particle";
import { ActionDialog } from "@/common/components/Dialog/ActionDialog";
import { DetailTitleBar } from "@/common/components/Panel/PageTitleBar";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import { StepTrail } from "@/common/components/Panel/StatusBlocks";
import {
  ClaimMain,
  type Verdict,
} from "@/features/claim/components/detail/ClaimMain";
import { ClaimSide } from "@/features/claim/components/detail/ClaimSide";
import {
  CLAIM_LIST_PATH,
  EMPTY_INSPECT,
} from "@/features/claim/constants/params";
import {
  useAcceptDispute,
  useKeepDispute,
  usePassInspection,
  useRefundUnanswered,
  useRejectInspection,
} from "@/features/claim/hooks/useAdminClaimMutations";
import { useGetClaimDetail } from "@/features/claim/hooks/useAdminClaimQueries";
import { useClaimTasks } from "@/features/claim/hooks/useClaimTasks";
import { useNextClaimTask } from "@/features/claim/hooks/useNextClaimTask";
import type { ClaimDetail as ClaimDetailData } from "@/features/claim/types";
import { resumedDueAt } from "@/features/claim/utils/due";
import {
  claimSteps,
  claimTaskKind,
  isFreightDispute,
} from "@/features/claim/utils/view";
import {
  DetailPlaceholder,
  DialogLead,
  NumberMeta,
} from "@/features/order/components/shared/detailParts";
import { useGetOrderDetail } from "@/features/order/hooks/useOrderQueries";
import { formatWon } from "@/features/order/utils/format";
import { useState } from "react";
import { useParams } from "react-router-dom";

function ClaimContent(props: { detail: ClaimDetailData }) {
  const { detail } = props;
  const { claim, disputePreview } = detail;
  const { claimId, claimNumber, reshipFee, type } = detail.claim.summary;
  const { data: order } = useGetOrderDetail(detail.orderId);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [reason, setReason] = useState("");
  const [isConfirming, setIsConfirming] = useState(false);
  const accept = useAcceptDispute();
  const keep = useKeepDispute();
  const refund = useRefundUnanswered();
  const openNext = useNextClaimTask();
  const pass = usePassInspection();
  const reject = useRejectInspection();
  const [inspect, setInspect] = useState(EMPTY_INSPECT);
  const { data: tasks } = useClaimTasks();
  const kind = claimTaskKind(
    detail,
    tasks?.find((task) => task.claimId === claimId)
  );
  const isFreight = isFreightDispute(detail);
  const isPending = [accept, keep, refund, pass, reject].some(
    (mutation) => mutation.isPending
  );
  const close = () => !isPending && setIsConfirming(false);
  const isPass = inspect.result === "PASS";
  const keepLabel = isFreight ? "바뀐 사유 유지" : "반려 유지";
  const extraFee = disputePreview?.total ?? 0;
  const paused = detail.claim.summary.dispute;
  const resumedDue =
    reshipFee?.status === "PENDING" &&
    reshipFee.dueAt &&
    paused?.deadlinePaused &&
    paused.filedAt
      ? resumedDueAt(reshipFee.dueAt, paused.filedAt)
      : null;

  const handleConfirm = async () => {
    try {
      if (kind === "INSPECTION") {
        if (inspect.result === "PASS") {
          await pass.mutateAsync({ claimId, claimNumber });
        } else if (inspect.reasonCode) {
          await reject.mutateAsync({
            claimId,
            claimNumber,
            reasonCode: inspect.reasonCode,
            message: inspect.message.trim(),
            photos: inspect.photos,
          });
        }
      } else if (kind === "DISPUTE" && verdict === "KEEP") {
        await keep.mutateAsync({
          claimId,
          claimNumber,
          reason: reason.trim(),
          isFreight,
        });
      } else if (kind === "DISPUTE") {
        await accept.mutateAsync({ claimId, reason: reason.trim() });
      } else {
        await refund.mutateAsync({ claimId, reason: reason.trim() });
      }
      setIsConfirming(false);
      setReason("");
      openNext(claimId);
    } catch {
      // 공용 알림이 이유를 띄운다. 쓴 글은 그대로 둔다
    }
  };

  return (
    <>
      <SplitPanel layout="detail">
        <PanelMain>
          <ClaimMain
            detail={detail}
            order={order}
            verdict={verdict}
            kind={kind}
          />
        </PanelMain>
        <ClaimSide
          detail={detail}
          order={order}
          verdict={verdict}
          onChangeVerdict={setVerdict}
          reason={reason}
          onChangeReason={setReason}
          inspect={inspect}
          onChangeInspect={setInspect}
          kind={kind}
          onSubmit={() => setIsConfirming(true)}
        />
      </SplitPanel>

      {isConfirming && kind === "INSPECTION" && (
        <ActionDialog
          title={isPass ? "검수 통과" : "검수 반려"}
          confirmLabel={isPass ? "검수 통과" : "검수 반려"}
          isSubmitting={isPending}
          onClose={close}
          onConfirm={handleConfirm}
        >
          <DialogLead>
            <b>{claimNumber}</b>의 검수를 {isPass ? "통과" : "반려"}로
            처리합니다.{" "}
            {!isPass ? (
              "적은 글과 사진을 소비자에게 보냅니다."
            ) : type === "RETURN" ? (
              <>
                소비자에게{" "}
                <b>{formatWon(claim.refund?.requestExpectedAmount ?? 0)}</b>을
                바로 환불합니다.
              </>
            ) : (
              "새 상품을 보낼 차례가 됩니다."
            )}{" "}
            되돌릴 수 없습니다.
          </DialogLead>
        </ActionDialog>
      )}
      {isConfirming && kind === "DISPUTE" && verdict === "KEEP" && (
        <ActionDialog
          title={keepLabel}
          confirmLabel={keepLabel}
          isSubmitting={isPending}
          onClose={close}
          onConfirm={handleConfirm}
        >
          <DialogLead>
            <b>{claimNumber}</b>의 {isFreight ? "바뀐 사유를" : "반려를"}{" "}
            유지합니다. 판정 사유를 소비자 문의에 답변으로{" "}
            {resumedDue ? (
              <>
                보내고, 재발송비 결제 기한이 <b>{resumedDue}</b>까지로 다시
                시작됩니다.
              </>
            ) : (
              "보냅니다."
            )}
          </DialogLead>
        </ActionDialog>
      )}
      {isConfirming && kind === "DISPUTE" && verdict === "ACCEPT" && (
        <ActionDialog
          title="이의 받아들이기"
          confirmLabel="이의 받아들이기"
          isSubmitting={isPending}
          onClose={close}
          onConfirm={handleConfirm}
        >
          <DialogLead>
            <b>{claimNumber}</b>의 이의를 받아들입니다.{" "}
            {!isFreight &&
              reshipFee?.status === "PENDING" &&
              `재발송비 ${formatWon(reshipFee.amount)} 청구를 취소하고 `}
            {isFreight && !detail.disputeRefundAmount ? (
              "배송비 결제 요청을 취소합니다."
            ) : (
              <>
                {isFreight && "뺀 배송비 "}
                <b>{formatWon(detail.disputeRefundAmount ?? 0)}</b>을 환불
                대기에 넣습니다.
              </>
            )}
            {extraFee > 0 && ` 배송비 ${formatWon(extraFee)}도 돌려줍니다.`}{" "}
            소비자와 브랜드에 결과를 알립니다. 되돌릴 수 없습니다.
          </DialogLead>
        </ActionDialog>
      )}
      {isConfirming && kind === "UNANSWERED" && (
        <ActionDialog
          title="운영자 환불"
          confirmLabel="환불 대기에 넣기"
          isSubmitting={isPending}
          onClose={close}
          onConfirm={handleConfirm}
        >
          <DialogLead>
            <b>{claimNumber}</b>
            {objectParticle(claimNumber)} 환불로 처리합니다.{" "}
            <b>{formatWon(detail.unansweredRefundAmount ?? 0)}</b>을 환불 대기에
            넣
            {type === "EXCHANGE"
              ? "고, 교환하려던 상품의 재고를 되돌립니다."
              : "습니다."}{" "}
            되돌릴 수 없습니다.
          </DialogLead>
        </ActionDialog>
      )}
    </>
  );
}

/** 반품·교환 상세(시안 06b B) — 왼쪽 내용, 오른쪽 지금 상황과 판정 */
export default function ClaimDetail() {
  const claimId = Number(useParams().claimId);
  const { data: detail, isError, refetch } = useGetClaimDetail(claimId);

  if (!detail) {
    return (
      <DetailPlaceholder
        title="반품·교환"
        listPath={CLAIM_LIST_PATH}
        backLabel="반품·교환 목록으로"
        isError={isError}
        onRetry={refetch}
      />
    );
  }
  const { claimNumber, typeLabel } = detail.claim.summary;
  return (
    <>
      <DetailTitleBar
        title={claimNumber}
        listPath={CLAIM_LIST_PATH}
        backLabel="반품·교환 목록으로"
        meta={<NumberMeta number={claimNumber} note={typeLabel} />}
      >
        <StepTrail {...claimSteps(detail)} />
      </DetailTitleBar>
      {/* 다음 할 일로 넘어가면 쓰던 판정을 비운다 */}
      <ClaimContent key={claimId} detail={detail} />
    </>
  );
}
