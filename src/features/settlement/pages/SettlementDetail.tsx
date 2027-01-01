import { CopyButton } from "@/common/components/Panel/CopyButton";
import { DueText } from "@/common/components/Panel/DueText";
import { HistorySection } from "@/common/components/Panel/HistorySection";
import { DetailTitleBar } from "@/common/components/Panel/PageTitleBar";
import {
  PanelActions,
  PanelSection,
  PanelSide,
  PanelSideBody,
} from "@/common/components/Panel/PanelSide";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import {
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import {
  DetailBody,
  OperatorAction,
  StepTrail,
} from "@/common/components/Panel/StatusBlocks";
import toast from "@/common/lib/toast";
import { useGetInfluencerMemberDetail } from "@/features/influencerMember/hooks/useInfluencerMember";
import { RecordMemoSection } from "@/features/recordMemo/components/RecordMemoSection";
import {
  AdjustmentSection,
  AmountSections,
} from "@/features/settlement/components/detail/Amounts";
import {
  EvidenceViewer,
  ExpectedValues,
  InvoiceCheckSection,
} from "@/features/settlement/components/detail/InvoiceFile";
import {
  NowPanel,
  RefundSection,
} from "@/features/settlement/components/detail/NowPanel";
import {
  EvidenceSection,
  GroupBuySection,
  OrderSection,
  PayoutSection,
} from "@/features/settlement/components/detail/Tables";
import {
  AccountDialog,
  ApproveDialog,
  ReceiptDialog,
  RecordDialog,
  RegisterDialog,
  RejectDialog,
  ResendDialog,
  type BrandInvoiceErrors,
  type RecordKind,
} from "@/features/settlement/components/dialogs/SettlementDialogs";
import {
  SETTLEMENT_LIST_PATH,
  SETTLEMENT_QUERY_KEYS,
} from "@/features/settlement/constants/params";
import {
  useAccountUnmask,
  useGetAdminSettlementDetail,
  useGetSettlementRefunds,
  useIssueBrandInvoice,
  useRedistribute,
  useSettlementAction,
  useVerifyTaxInvoice,
} from "@/features/settlement/hooks/useAdminSettlement";
import { useNextTodo } from "@/features/settlement/hooks/useSettlementBoard";
import { adminSettlementService } from "@/features/settlement/services/adminSettlementService";
import type {
  ClawbackListItem,
  SettlementDetail,
  TaxDocument,
} from "@/features/settlement/types";
import {
  NETWORK_ERROR_MESSAGE,
  readApiError,
  saveBlob,
} from "@/features/settlement/utils/apiError";
import {
  isRetryOver,
  todoKey as todoKeyOf,
} from "@/features/settlement/utils/board";
import { won } from "@/features/settlement/utils/format";
import {
  detailTasks,
  TASK_TEXT,
  type DetailTask,
} from "@/features/settlement/utils/tasks";
import { useCallback, useState } from "react";
import type { ReactNode } from "react";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";

/** 상태가 바뀌어 지금 처리가 맞지 않는다 — 창을 닫고 최신 상세를 다시 읽는다 */
const STALE_CODES = [
  "SETTLEMENT_STATE_CHANGED",
  "SETTLEMENT_TAX_DOCUMENT_STATE_CHANGED",
  "SETTLEMENT_PAYOUT_RETRY_EXCEEDED",
  "SETTLEMENT_NOT_FOUND",
];

const NO_ERRORS: BrandInvoiceErrors = { file: null, approvalNumber: null };
const NO_REFUNDS: Array<ClawbackListItem> = [];

type DialogState =
  | "RESEND"
  | "APPROVE"
  | "REJECT"
  | "REGISTER"
  | "ACCOUNT"
  | "RECEIPT"
  | RecordKind;

/** 정산 확인 › (조정 협의) › 지급 예정(지급 실패) › 지급 완료 */
function stepsOf(detail: SettlementDetail) {
  const isAdjusting = detail.status === "ADJUSTING";
  const steps = [
    "정산 확인",
    ...(isAdjusting ? ["조정 협의"] : []),
    detail.status === "PAYOUT_FAILED" ? "지급 실패" : "지급 예정",
    "지급 완료",
  ];
  const current =
    detail.status === "REVIEWING"
      ? 0
      : detail.status === "PAID"
        ? steps.length - 1
        : 1;
  return { steps, current };
}

/**
 * `/settlement/group-buy/:id` — 정산 상세(ui-admin-07a B · C). 왼쪽은 금액 · 지급 · 증빙 · 주문,
 * 오른쪽은 지금 할 일과 이력. `?todo=`가 가리키는 일이 「지금」에 열린다.
 */
export default function SettlementDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { state } = useLocation();
  const listSearch =
    (state as { listSearch?: string } | null)?.listSearch ?? "";
  const {
    data: detail,
    isPending,
    error,
    refetch,
  } = useGetAdminSettlementDetail(Number(id));

  if (detail)
    // 다른 정산이 열리면 창 · 크게 보기 · 계좌번호 보기를 처음으로 되돌린다
    return (
      <DetailContent
        key={detail.settlementId}
        detail={detail}
        listSearch={listSearch}
      />
    );
  return (
    <>
      <DetailTitleBar
        title="정산"
        listPath={SETTLEMENT_LIST_PATH}
        backLabel="정산 목록으로"
      />
      <SplitPanel layout="single">
        <PanelMain>
          {isPending && Number(id) > 0 ? (
            <PanelEmpty>불러오는 중…</PanelEmpty>
          ) : (
            <DetailError
              error={error}
              onRetry={() => refetch()}
              onList={() => navigate(`${SETTLEMENT_LIST_PATH}${listSearch}`)}
            />
          )}
        </PanelMain>
      </SplitPanel>
    </>
  );
}

function DetailError(props: {
  error: unknown;
  onRetry: () => void;
  onList: () => void;
}) {
  const { error, onRetry, onList } = props;
  const status = (error as { response?: { status?: number } } | null)?.response
    ?.status;
  if (!error || status === 404) {
    return (
      <PanelEmpty
        title="정산을 찾을 수 없습니다"
        action={
          <button type="button" className={PANEL_BTN} onClick={onList}>
            정산 목록으로
          </button>
        }
      />
    );
  }
  return (
    <PanelEmpty
      title="정산을 불러오지 못했습니다"
      action={
        <button type="button" className={PANEL_BTN} onClick={onRetry}>
          다시 불러오기
        </button>
      }
    >
      잠시 뒤 다시 시도해 주세요
    </PanelEmpty>
  );
}

function DetailContent(props: {
  detail: SettlementDetail;
  listSearch: string;
}) {
  const { detail, listSearch } = props;
  const { settlementId, overview } = detail;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const findNextTodo = useNextTodo();
  const { data: refunds = NO_REFUNDS } = useGetSettlementRefunds(detail);
  const { data: creator } = useGetInfluencerMemberDetail(overview.creatorId);

  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [viewingId, setViewingId] = useState<number | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [invoiceErrors, setInvoiceErrors] = useState(NO_ERRORS);
  const [isDownloading, setIsDownloading] = useState(false);
  const account = useAccountUnmask(detail);
  const isRevealed = account.isOpen;

  const redistribute = useRedistribute(settlementId);
  const verify = useVerifyTaxInvoice(settlementId);
  const issue = useIssueBrandInvoice(settlementId);
  const action = useSettlementAction(settlementId);

  const tasks = detailTasks(detail, refunds);
  const todoKey = searchParams.get("todo");
  const task = tasks.find(({ key }) => key === todoKey) ?? tasks[0] ?? null;
  const viewing =
    detail.taxDocuments.find((doc) => doc.documentId === viewingId) ?? null;
  const isVerifying = task?.kind === "VERIFY";

  const closeDialog = () => {
    setDialog(null);
    setResendError(null);
    setInvoiceErrors(NO_ERRORS);
  };
  const closeViewer = useCallback(() => setViewingId(null), []);

  /** 처리한 뒤 — 다음 할 일을 연다. 남은 것이 없으면 목록으로 돌아간다 */
  const openNext = async (doneKey: string) => {
    closeDialog();
    try {
      const next = await findNextTodo(doneKey);
      setViewingId(null);
      navigate(
        next
          ? `${SETTLEMENT_LIST_PATH}/${next.settlementId}?todo=${encodeURIComponent(todoKeyOf(next))}`
          : `${SETTLEMENT_LIST_PATH}${listSearch}`,
        { state: { listSearch }, replace: true }
      );
    } catch {
      // 처리는 끝났다 — 다음 일을 찾지 못하면 바뀐 모습으로 이 화면에 남는다
    }
  };

  const handleFailure = async (cause: unknown) => {
    const { code, message } = await readApiError(cause);
    toast.error(message ?? NETWORK_ERROR_MESSAGE);
    if (code && STALE_CODES.includes(code)) {
      closeDialog();
      await redistribute.refresh();
    }
  };

  const downloadStatement = async () => {
    setIsDownloading(true);
    try {
      const blob = await adminSettlementService.downloadStatement(settlementId);
      saveBlob(blob, `정산명세_${detail.settlementNumber}.xlsx`);
    } catch (cause) {
      await handleFailure(cause);
    } finally {
      setIsDownloading(false);
    }
  };

  const submitVerify = (
    document: TaxDocument,
    key: string,
    rejectReason?: string
  ) =>
    verify.mutate(
      {
        documentId: document.documentId,
        result: rejectReason ? "REJECT" : "APPROVE",
        rejectReason,
      },
      {
        onSuccess: () => {
          toast.success(
            rejectReason
              ? "세금계산서를 반려했습니다."
              : "세금계산서를 승인했습니다."
          );
          void openNext(key);
        },
        onError: handleFailure,
      }
    );

  const submitAction = (
    run: () => Promise<void>,
    doneText: string,
    doneKey: string
  ) =>
    action.mutate(run, {
      onSuccess: () => {
        toast.success(doneText);
        void openNext(doneKey);
      },
      onError: handleFailure,
    });

  const openViewer = (document: TaxDocument) =>
    setViewingId(document.documentId);
  const creatorTaxText =
    overview.creatorBusinessType === "BUSINESS"
      ? (creator?.business.taxTypeLabel ?? "사업자")
      : "비사업자";

  return (
    <>
      <DetailTitleBar
        title={detail.settlementNumber}
        meta={
          <>
            <CopyButton text={detail.settlementNumber} />
            <span className="ml-3">{overview.groupBuyTitle}</span>
          </>
        }
        listPath={SETTLEMENT_LIST_PATH}
        backLabel="정산 목록으로"
      >
        <StepTrail {...stepsOf(detail)} />
      </DetailTitleBar>
      <SplitPanel layout="detail">
        <PanelMain>
          {viewing && (
            <EvidenceViewer
              detail={detail}
              document={viewing}
              onClose={closeViewer}
            >
              {isVerifying &&
                viewing.documentId === task.document.documentId && (
                  <ExpectedValues detail={detail} document={viewing} isWide />
                )}
            </EvidenceViewer>
          )}
          {/* 닫으면 보던 자리로 돌아오게 지우지 않고 숨긴다 */}
          <div className={viewing ? "hidden" : "flex min-h-0 flex-1 flex-col"}>
            <DetailBody>
              {isVerifying && (
                <InvoiceCheckSection
                  detail={detail}
                  document={task.document}
                  onOpen={() => openViewer(task.document)}
                />
              )}
              <AdjustmentSection detail={detail} />
              <AmountSections detail={detail} />
              <div className="border-t border-sz-n-200">
                <PayoutSection
                  detail={detail}
                  isRevealed={isRevealed}
                  onToggleAccount={
                    account.canOpen
                      ? () =>
                          isRevealed ? account.close() : setDialog("ACCOUNT")
                      : undefined
                  }
                />
                <EvidenceSection detail={detail} onView={openViewer} />
                <OrderSection
                  detail={detail}
                  isDownloading={isDownloading}
                  onDownload={downloadStatement}
                />
                <GroupBuySection
                  detail={detail}
                  creatorTaxText={creatorTaxText}
                />
              </div>
            </DetailBody>
          </div>
        </PanelMain>
        <PanelSide>
          <PanelSideBody key={task?.key ?? "none"}>
            <NowPanel
              detail={detail}
              task={task}
              refunds={refunds}
              isRevealed={isRevealed}
            />
            {tasks.length > 1 && (
              <PanelSection title="운영자 처리">
                {tasks
                  .filter((other) => other !== task)
                  .map((other) => (
                    <OperatorAction
                      key={other.key}
                      label={
                        other.kind === "RESEND" && isRetryOver(detail)
                          ? "지급 완료 처리"
                          : TASK_TEXT[other.kind]
                      }
                      note={<TaskNote task={other} />}
                      onClick={() => {
                        setViewingId(null);
                        setSearchParams(
                          { todo: other.key },
                          { replace: true, state: { listSearch } }
                        );
                      }}
                    />
                  ))}
              </PanelSection>
            )}
            <RecordMemoSection
              type="SETTLEMENT"
              targetIds={[settlementId]}
              listKeys={[SETTLEMENT_QUERY_KEYS.LIST]}
            />
            <RefundSection
              detail={detail}
              refunds={
                task?.kind === "CLAIM" || task?.kind === "DEPOSIT"
                  ? refunds.filter((row) => row !== task.clawback)
                  : refunds
              }
            />
            <HistorySection
              key={settlementId}
              items={detail.history.map((row, index) => ({
                key: index,
                label: [row.label, row.detail].filter(Boolean).join(" · "),
                at: row.occurredAt,
                actor: row.actorLabel,
              }))}
            />
          </PanelSideBody>
          {task && (
            <TaskActions
              detail={detail}
              task={task}
              onOpen={(kind) => setDialog(kind)}
            />
          )}
        </PanelSide>
      </SplitPanel>

      {dialog === "ACCOUNT" && (
        <AccountDialog
          isSubmitting={account.isOpening}
          onClose={closeDialog}
          onSubmit={(reason) =>
            account.open(reason, { onSuccess: closeDialog })
          }
        />
      )}
      {dialog === "RESEND" && detail.rail.failedPayout && task && (
        <ResendDialog
          detail={detail}
          isSubmitting={redistribute.isPending}
          serverError={resendError}
          onClose={closeDialog}
          onSubmit={(payload) => {
            setResendError(null);
            redistribute.mutate(payload, {
              onSuccess: () => {
                toast.success("다시 보내기를 요청했습니다.");
                void openNext(task.key);
              },
              onError: async (cause) => {
                const { code, message } = await readApiError(cause);
                // 계좌가 없으면 다른 계좌를 고를 수 있게 창에 남긴다
                if (code === "SETTLEMENT_ACCOUNT_MISSING") {
                  setResendError(message ?? "등록한 계좌가 없습니다.");
                  return;
                }
                await handleFailure(cause);
              },
            });
          }}
        />
      )}
      {dialog === "APPROVE" && task?.kind === "VERIFY" && (
        <ApproveDialog
          detail={detail}
          isSubmitting={verify.isPending}
          onClose={closeDialog}
          onSubmit={() => submitVerify(task.document, task.key)}
        />
      )}
      {dialog === "REJECT" && task?.kind === "VERIFY" && (
        <RejectDialog
          detail={detail}
          isSubmitting={verify.isPending}
          onClose={closeDialog}
          onSubmit={(reason) => submitVerify(task.document, task.key, reason)}
        />
      )}
      {dialog === "REGISTER" &&
        (task?.kind === "FEE" || task?.kind === "CREDIT") && (
          <RegisterDialog
            detail={detail}
            document={task.document}
            isSubmitting={issue.isPending}
            serverErrors={invoiceErrors}
            onClose={closeDialog}
            onSubmit={(payload) => {
              setInvoiceErrors(NO_ERRORS);
              issue.mutate(payload, {
                onSuccess: () => {
                  toast.success(
                    task.kind === "FEE"
                      ? "수수료 세금계산서를 등록했습니다."
                      : "수정세금계산서를 등록했습니다."
                  );
                  void openNext(task.key);
                },
                onError: async (cause) => {
                  const { code, message } = await readApiError(cause);
                  if (code === "SETTLEMENT_TAX_INVOICE_NUMBER_INVALID") {
                    setInvoiceErrors({
                      file: null,
                      approvalNumber: message ?? "승인번호를 확인해 주세요.",
                    });
                    return;
                  }
                  if (code === "INVALID_INPUT") {
                    setInvoiceErrors({
                      file: message ?? "파일을 확인해 주세요.",
                      approvalNumber: null,
                    });
                    return;
                  }
                  await handleFailure(cause);
                },
              });
            }}
          />
        )}
      {dialog === "RECEIPT" && task?.kind === "RECEIPT" && (
        <ReceiptDialog
          detail={detail}
          amount={task.document.totalAmount}
          isSubmitting={action.isPending}
          onClose={closeDialog}
          onSubmit={(message) =>
            submitAction(
              () =>
                adminSettlementService.requestReceipt(
                  settlementId,
                  task.document.documentId,
                  message
                ),
              "현금영수증을 요청했습니다.",
              task.key
            )
          }
        />
      )}
      {dialog === "PAY_DONE" && detail.rail.failedPayout && task && (
        <RecordDialog
          kind="PAY_DONE"
          settlementNumber={detail.settlementNumber}
          amount={detail.rail.failedPayout.amount}
          partyName={
            detail.rail.failedPayout.payee === "BRAND"
              ? overview.brandName
              : overview.showroomName
          }
          isSubmitting={action.isPending}
          onClose={closeDialog}
          onSubmit={(remittedOn, reference) =>
            submitAction(
              () =>
                adminSettlementService.completePayout(
                  settlementId,
                  detail.rail.failedPayout!.payoutId,
                  { remittedOn, reference }
                ),
              "지급 완료로 처리했습니다.",
              task.key
            )
          }
        />
      )}
      {(task?.kind === "CLAIM" || task?.kind === "DEPOSIT") &&
        dialog === task.kind && (
          <RecordDialog
            kind={task.kind}
            settlementNumber={detail.settlementNumber}
            amount={task.clawback.brandAmount}
            partyName={overview.brandName}
            isSubmitting={action.isPending}
            onClose={closeDialog}
            onSubmit={(date, method) => {
              const { clawbackNumber } = task.clawback;
              submitAction(
                () =>
                  task.kind === "CLAIM"
                    ? adminSettlementService.claimClawback(clawbackNumber, {
                        claimedOn: date,
                        method,
                      })
                    : adminSettlementService.recoverClawback(
                        clawbackNumber,
                        date
                      ),
                task.kind === "CLAIM"
                  ? "청구 완료로 처리했습니다."
                  : "입금 완료로 처리했습니다.",
                task.key
              );
            }}
          />
        )}
    </>
  );
}

function TaskNote(props: { task: DetailTask }) {
  const { task } = props;
  if (task.kind === "RESEND") return <>지급 실패</>;
  if (task.kind === "CLAIM" || task.kind === "DEPOSIT")
    return <>{won(task.clawback.brandAmount)}</>;
  return <DueText dueAt={task.document.dueDate} />;
}

/** 오른쪽 맨 아래 버튼 */
function TaskActions(props: {
  detail: SettlementDetail;
  task: DetailTask;
  onOpen: (dialog: DialogState) => void;
}) {
  const { detail, task, onOpen } = props;
  const button = (
    label: ReactNode,
    dialog: DialogState,
    isDisabled = false
  ) => (
    <button
      type="button"
      className={PANEL_BTN_PRIMARY}
      disabled={isDisabled}
      onClick={() => onOpen(dialog)}
    >
      {label}
    </button>
  );
  switch (task.kind) {
    case "RESEND":
      if (isRetryOver(detail))
        return (
          <PanelActions>{button("지급 완료 처리", "PAY_DONE")}</PanelActions>
        );
      return (
        <PanelActions>
          {button(
            `${won(detail.rail.failedPayout?.amount ?? 0)} 다시 보내기`,
            "RESEND",
            !detail.actions.canRedistribute
          )}
        </PanelActions>
      );
    case "VERIFY":
      return (
        <PanelActions>
          <button
            type="button"
            className={PANEL_BTN}
            onClick={() => onOpen("REJECT")}
          >
            반려
          </button>
          {button("승인", "APPROVE")}
        </PanelActions>
      );
    case "RECEIPT":
      return (
        <PanelActions>{button("현금영수증 요청", "RECEIPT")}</PanelActions>
      );
    case "CLAIM":
      return <PanelActions>{button("청구 완료 처리", "CLAIM")}</PanelActions>;
    case "DEPOSIT":
      return <PanelActions>{button("입금 완료 처리", "DEPOSIT")}</PanelActions>;
    default:
      return (
        <PanelActions>{button(TASK_TEXT[task.kind], "REGISTER")}</PanelActions>
      );
  }
}
