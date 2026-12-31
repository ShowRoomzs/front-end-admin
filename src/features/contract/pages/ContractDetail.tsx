import toast from "@/common/lib/toast";
import {
  DetailTitleBar,
  type FromListState,
} from "@/common/components/Panel/PageTitleBar";
import { HistorySection } from "@/common/components/Panel/HistorySection";
import {
  PanelActions,
  PanelSide,
  PanelSideBody,
} from "@/common/components/Panel/PanelSide";
import {
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import { SplitPanel } from "@/common/components/Panel/SplitPanel";
import { StepTrail } from "@/common/components/Panel/StatusBlocks";
import { useUnsavedText } from "@/common/hooks/useUnsavedText";
import { getNextTaskId } from "@/common/utils/nextTask";
import { ContractInfo } from "@/features/contract/components/detail/ContractInfo";
import ContractPaper from "@/features/contract/components/detail/ContractPaper";
import {
  ClosedStatus,
  CreationStatus,
  GroupBuyAndDocuments,
  ReviewStatus,
  SigningStatus,
  TerminationRequestStatus,
  type UploadType,
} from "@/features/contract/components/detail/ContractStatus";
import ApproveDialog from "@/features/contract/components/dialogs/ApproveDialog";
import CancelDialog from "@/features/contract/components/dialogs/CancelDialog";
import {
  CreateGroupBuyDialog,
  RejectDialog,
  TerminateDialog,
  TerminationRejectDialog,
} from "@/features/contract/components/dialogs/ContractDialogs";
import { DOCUMENT_LABEL } from "@/features/contract/constants/labels";
import {
  CLOSED_LABEL,
  CONTRACT_LIST_PATH,
} from "@/features/contract/constants/params";
import {
  useApproveContract,
  useCancelContract,
  useCreateGroupBuy,
  useRejectContract,
  useRejectTerminationRequest,
  useTerminateContract,
  useUpdateSignatures,
  useUploadDocument,
} from "@/features/contract/hooks/useAdminContractMutations";
import { useGetAdminContractDetail } from "@/features/contract/hooks/useAdminContractQueries";
import { useContractTasks } from "@/features/contract/hooks/useContractTasks";
import { adminContractService } from "@/features/contract/services/adminContractService";
import type {
  AdminContractDetail,
  AdminContractDownloadResponse,
  ContractStatus,
} from "@/features/contract/types";
import {
  getApiErrorCode,
  getApiErrorMessage,
} from "@/features/contract/utils/apiError";
import { toHistoryEntries } from "@/features/contract/utils/history";
import {
  initialDrafts,
  isDraftDirty,
  readDrafts,
  type SignDrafts,
} from "@/features/contract/utils/signature";
import { isSignatureOverdue } from "@/features/contract/utils/view";
import { objectParticle } from "@/common/utils/particle";
import axios from "axios";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  useLocation,
  useNavigate,
  useParams as useRouteParams,
} from "react-router-dom";

type DialogKind =
  | "approve"
  | "reject"
  | "createGroupBuy"
  | "cancel"
  | "terminate"
  | "rejectTermination";

const STEPS = ["검토", "서명", "공구 생성", "계약 성립"];
const STEP_OF: Partial<Record<ContractStatus, number>> = {
  REVIEW_PENDING: 0,
  SIGNING: 1,
  CONCLUSION_PENDING: 2,
  CONCLUDED: 3,
};

/** 오른쪽 위 — 진행 중이면 단계(해지 요청은 맨 끝에 더한다), 반려는 파란 한 단어, 끝난 계약은 검정 한 단어 */
function Progress({ detail }: { detail: AdminContractDetail }) {
  const { status } = detail.contract;
  const closed = CLOSED_LABEL[status];
  if (detail.terminationRequest) {
    return <StepTrail steps={[...STEPS, "해지 요청"]} current={STEPS.length} />;
  }
  const word = status === "REVIEW_REJECTED" ? "검토 반려" : closed;
  if (word) {
    return (
      <p
        className={`shrink-0 text-[13px] font-semibold ${closed ? "text-sz-n-900" : "text-sz-accent-600"}`}
      >
        {word}
      </p>
    );
  }
  return <StepTrail steps={STEPS} current={STEP_OF[status] ?? 0} />;
}

/** 누른 순간 창을 먼저 열어야 팝업으로 막히지 않는다. 실패하면 빈 창을 닫는다(이유는 공용 알림) */
async function openDownload(
  load: () => Promise<AdminContractDownloadResponse>
) {
  const popup = window.open("", "_blank");
  try {
    const { downloadUrl } = await load();
    if (popup) popup.location.href = downloadUrl;
    else window.location.href = downloadUrl;
  } catch {
    popup?.close();
  }
}

/** 계약 상세(시안 01) — 왼쪽 계약서, 오른쪽 지금 할 일과 계약 정보 */
export default function ContractDetail() {
  const { id } = useRouteParams<{ id: string }>();
  const contractId = Number(id);
  const { data, isError, refetch } = useGetAdminContractDetail(contractId);

  if (!data) {
    return (
      <>
        <DetailTitleBar
          title="계약"
          listPath={CONTRACT_LIST_PATH}
          backLabel="계약 목록으로"
        />
        <SplitPanel layout="single">
          {isError || !(contractId > 0) ? (
            <PanelEmpty
              title="계약을 불러오지 못했습니다"
              action={
                <button
                  type="button"
                  className={PANEL_BTN}
                  onClick={() => refetch()}
                >
                  다시 불러오기
                </button>
              }
            >
              잠시 뒤 다시 시도해 주세요
            </PanelEmpty>
          ) : (
            <PanelEmpty>불러오는 중…</PanelEmpty>
          )}
        </SplitPanel>
      </>
    );
  }
  // 다음 계약으로 넘어가면 창 · 입력 · 스크롤을 새로 시작한다
  return <Loaded key={contractId} detail={data} onRefetch={refetch} />;
}

function Loaded(props: {
  detail: AdminContractDetail;
  onRefetch: () => unknown;
}) {
  const { detail, onRefetch } = props;
  const { contract, permissions, documents, terminationRequest } = detail;
  const { contractId, status } = contract;
  const title = contract.title ?? "(공구명 없음)";
  const navigate = useNavigate();
  const { state } = useLocation();
  const tasks = useContractTasks("");

  const [dialog, setDialog] = useState<DialogKind | null>(null);
  const closeDialog = () => setDialog(null);

  // 저장하거나 새로 받으면(version이 바뀌면) 서버 값으로 돌아간다
  const [draftState, setDraftState] = useState<{
    version: number;
    drafts: SignDrafts;
  } | null>(null);
  const drafts =
    draftState?.version === detail.version
      ? draftState.drafts
      : initialDrafts(detail);
  const isDirty = isDraftDirty(detail, drafts);
  const [signError, setSignError] = useState<string | null>(null);
  const [isEditingSign, setIsEditingSign] = useState(false);
  const isSignOpen = status === "SIGNING" || isEditingSign;
  useUnsavedText(isSignOpen && isDirty);
  const changeDrafts = (next: SignDrafts) => {
    setSignError(null);
    setDraftState({ version: detail.version, drafts: next });
  };

  const paperRef = useRef<HTMLDivElement>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const jumpTo = (key: string) => {
    setActiveKey(key);
    paperRef.current
      ?.querySelector(`[data-jump="${key}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pickedType, setPickedType] = useState<UploadType | null>(null);

  const approve = useApproveContract();
  const reject = useRejectContract();
  const updateSignatures = useUpdateSignatures();
  const createGroupBuy = useCreateGroupBuy();
  const cancel = useCancelContract();
  const terminate = useTerminateContract();
  const rejectTermination = useRejectTerminationRequest();
  const upload = useUploadDocument();

  /** 처리할 일이었으면 다음 할 일을 열고(없으면 목록), 아니면 이 자리에 머문다 */
  const finish = (message: string) => {
    closeDialog();
    const ids = [...new Set(tasks.rows.map((row) => row.item.contractId))];
    if (!ids.includes(contractId)) {
      toast.success(message);
      return;
    }
    const from = state as FromListState | null;
    const nextId = getNextTaskId(ids, contractId);
    toast.success(message, {
      action: {
        label: "보기",
        onClick: () =>
          navigate(`${CONTRACT_LIST_PATH}/${contractId}`, { state: from }),
      },
    });
    if (nextId) {
      navigate(`${CONTRACT_LIST_PATH}/${nextId}`, { state: from });
    } else {
      navigate(CONTRACT_LIST_PATH);
    }
  };

  const saveSignatures = () => {
    const result = readDrafts(detail, drafts);
    if ("error" in result) {
      setSignError(result.error);
      return;
    }
    updateSignatures.mutate(
      { contractId, body: { ...result, version: detail.version } },
      {
        onSuccess: () => {
          setDraftState(null);
          setIsEditingSign(false);
          toast.success(
            result.brandSignedAt && result.creatorSignedAt
              ? `${title}의 두 사람 서명을 저장했습니다.`
              : `${title}의 서명을 저장했습니다.`
          );
        },
        onError: (error) => {
          if (getApiErrorCode(error) === "CONTRACT_MODIFIED_ELSEWHERE") {
            toast.info(
              "다른 운영자가 먼저 저장했습니다. 바뀐 내용을 불러왔습니다."
            );
            setDraftState(null);
            onRefetch();
            return;
          }
          toast.error(
            getApiErrorMessage(error) ?? "서명을 저장하지 못했습니다.",
            { description: "적은 시각은 그대로 있습니다." }
          );
        },
      }
    );
  };

  const uploadFile = (file: File | undefined) => {
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (!file || !pickedType) return;
    if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) {
      toast.error("PDF 파일만 올릴 수 있습니다.");
      return;
    }
    upload.mutate(
      { contractId, documentType: pickedType, file },
      {
        onSuccess: () =>
          toast.success(`${DOCUMENT_LABEL[pickedType]}를 올렸습니다.`),
        onError: (error) => {
          // 저장소로 바로 올리다 실패한 것은 공용 알림이 모른다
          if (!axios.isAxiosError(error)) {
            toast.error("파일을 올리지 못했습니다.", {
              description: "잠시 뒤 다시 시도해 주세요.",
            });
          }
        },
      }
    );
  };

  const signProps = {
    detail,
    drafts,
    onChangeDrafts: changeDrafts,
    error: signError,
  };
  const openButton = (label: string, kind: DialogKind, isPrimary = false) => (
    <button
      type="button"
      className={isPrimary ? PANEL_BTN_PRIMARY : PANEL_BTN}
      onClick={() => setDialog(kind)}
    >
      {label}
    </button>
  );

  let actions: ReactNode = null;
  if (terminationRequest) {
    actions = (
      <PanelActions>
        {openButton("요청 반려", "rejectTermination")}
        {permissions.canTerminate && openButton("해지 처리", "terminate", true)}
      </PanelActions>
    );
  } else if (status === "REVIEW_PENDING") {
    actions = (
      <PanelActions>
        {permissions.canReject && openButton("검토 반려", "reject")}
        <button
          type="button"
          className={PANEL_BTN_PRIMARY}
          disabled={!permissions.canApprove || !!contract.sanctionHold}
          onClick={() => setDialog("approve")}
        >
          검토 승인
        </button>
      </PanelActions>
    );
  } else if (status === "SIGNING") {
    actions = (
      <PanelActions>
        {permissions.canCancel && openButton("운영자 취소", "cancel")}
        <button
          type="button"
          className={PANEL_BTN_PRIMARY}
          disabled={
            !isDirty ||
            !permissions.canUpdateSignature ||
            isSignatureOverdue(detail) ||
            updateSignatures.isPending
          }
          onClick={saveSignatures}
        >
          서명 저장
        </button>
      </PanelActions>
    );
  } else if (status === "CONCLUSION_PENDING") {
    actions = (
      <PanelActions>
        {permissions.canTerminate && openButton("해지 처리", "terminate")}
        <button
          type="button"
          className={PANEL_BTN_PRIMARY}
          disabled={
            !permissions.canCreateGroupBuy ||
            !!contract.sanctionHold ||
            isEditingSign
          }
          onClick={() => setDialog("createGroupBuy")}
        >
          공구 생성
        </button>
      </PanelActions>
    );
  } else if (status === "CONCLUDED") {
    const isSelling = ["IN_PROGRESS", "SUSPENSION_SCHEDULED"].includes(
      detail.groupBuy.status ?? ""
    );
    if (permissions.canTerminate) {
      actions = (
        <PanelActions>{openButton("해지 처리", "terminate")}</PanelActions>
      );
    } else if (isSelling) {
      actions = (
        <PanelActions note="공구가 시작된 뒤에는 공구 관리에서 중단합니다" />
      );
    }
  }

  const dialogProps = { detail, onClose: closeDialog };

  return (
    <>
      <DetailTitleBar
        title={title}
        listPath={CONTRACT_LIST_PATH}
        backLabel="계약 목록으로"
      >
        <Progress detail={detail} />
      </DetailTitleBar>

      <SplitPanel layout="detail">
        <ContractPaper
          detail={detail}
          activeKey={activeKey}
          scrollRef={paperRef}
          // 검토를 지난 계약은 이미 만들어 둔 계약서만 받을 수 있다
          canDownload={
            status === "REVIEW_PENDING" ||
            documents.some(
              (document) =>
                document.type === "GENERATED_DRAFT" && document.exists
            )
          }
          onDownload={() =>
            openDownload(() => adminContractService.getDraft(contractId))
          }
        />
        <PanelSide>
          <PanelSideBody>
            <TerminationRequestStatus detail={detail} />
            {status === "REVIEW_PENDING" && (
              <ReviewStatus detail={detail} onJump={jumpTo} />
            )}
            {status === "SIGNING" && <SigningStatus {...signProps} />}
            {status === "CONCLUSION_PENDING" && (
              <CreationStatus
                {...signProps}
                hasNow={!terminationRequest}
                uploadingType={upload.isPending ? pickedType : null}
                onPickFile={(type) => {
                  setPickedType(type);
                  fileInputRef.current?.click();
                }}
                isEditing={isEditingSign}
                onToggleEdit={() => {
                  setDraftState(null);
                  setSignError(null);
                  setIsEditingSign(!isEditingSign);
                }}
                isDirty={isDirty}
                isSaving={updateSignatures.isPending}
                onSave={saveSignatures}
              />
            )}
            <ClosedStatus detail={detail} />
            {(status === "CONCLUDED" || status === "TERMINATED") && (
              <GroupBuyAndDocuments
                detail={detail}
                hasGroupBuy={status === "CONCLUDED"}
                onDownload={(type) =>
                  openDownload(() =>
                    adminContractService.getDocument(contractId, type)
                  )
                }
              />
            )}
            <ContractInfo detail={detail} onJump={jumpTo} />
            <HistorySection items={toHistoryEntries(detail)} />
          </PanelSideBody>
          {actions}
        </PanelSide>
      </SplitPanel>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(event) => uploadFile(event.target.files?.[0])}
      />

      {dialog === "approve" && (
        <ApproveDialog
          {...dialogProps}
          isSubmitting={approve.isPending}
          onConfirm={(body) =>
            approve.mutate(
              { contractId, body },
              { onSuccess: () => finish(`${title} 계약을 승인했습니다.`) }
            )
          }
        />
      )}
      {dialog === "reject" && (
        <RejectDialog
          {...dialogProps}
          isSubmitting={reject.isPending}
          onConfirm={(body) =>
            reject.mutate(
              { contractId, body },
              { onSuccess: () => finish(`${title} 계약을 반려했습니다.`) }
            )
          }
        />
      )}
      {dialog === "createGroupBuy" && (
        <CreateGroupBuyDialog
          {...dialogProps}
          isSubmitting={createGroupBuy.isPending}
          onConfirm={() =>
            createGroupBuy.mutate(contractId, {
              onSuccess: () =>
                finish(`${title}${objectParticle(title)} 만들었습니다.`),
            })
          }
        />
      )}
      {dialog === "cancel" && (
        <CancelDialog
          {...dialogProps}
          isSubmitting={cancel.isPending}
          onConfirm={(body) =>
            cancel.mutate(
              { contractId, body },
              { onSuccess: () => finish(`${title} 계약을 취소했습니다.`) }
            )
          }
        />
      )}
      {dialog === "terminate" && (
        <TerminateDialog
          {...dialogProps}
          isSubmitting={terminate.isPending}
          onConfirm={(body) =>
            terminate.mutate(
              { contractId, body },
              { onSuccess: () => finish(`${title} 계약을 해지했습니다.`) }
            )
          }
        />
      )}
      {dialog === "rejectTermination" && terminationRequest && (
        <TerminationRejectDialog
          {...dialogProps}
          isSubmitting={rejectTermination.isPending}
          onConfirm={(note) =>
            rejectTermination.mutate(
              {
                contractId,
                body: { requestId: terminationRequest.requestId, note },
              },
              {
                onSuccess: () => finish(`${title}의 해지 요청을 반려했습니다.`),
              }
            )
          }
        />
      )}
    </>
  );
}
