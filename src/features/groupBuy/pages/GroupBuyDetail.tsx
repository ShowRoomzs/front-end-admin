import { HistorySection } from "@/common/components/Panel/HistorySection";
import {
  DetailTitleBar,
  type FromListState,
} from "@/common/components/Panel/PageTitleBar";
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
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import { StepTrail } from "@/common/components/Panel/StatusBlocks";
import toast from "@/common/lib/toast";
import { getNextTaskId } from "@/common/utils/nextTask";
import { objectParticle } from "@/common/utils/particle";
import {
  getApiErrorCode,
  getApiErrorMessage,
} from "@/features/contract/utils/apiError";
import { monthDayTime } from "@/features/contract/utils/datetime";
import GroupBuyInfo from "@/features/groupBuy/components/detail/GroupBuyInfo";
import GroupBuyStatus from "@/features/groupBuy/components/detail/GroupBuyStatus";
import PostPaper from "@/features/groupBuy/components/detail/PostPaper";
import PostToolbar, {
  type DetailTab,
} from "@/features/groupBuy/components/detail/PostToolbar";
import SalesBoard from "@/features/groupBuy/components/detail/SalesBoard";
import {
  HidePostDialog,
  NoteDialog,
  OpenApproveDialog,
  OpenRejectDialog,
  WithdrawDialog,
} from "@/features/groupBuy/components/dialogs/DecisionDialogs";
import SuspendDialog from "@/features/groupBuy/components/dialogs/SuspendDialog";
import { GROUP_BUY_LIST_PATH } from "@/features/groupBuy/constants/params";
import {
  useApproveOpen,
  useDecideRequest,
  useEmergencySuspend,
  useExecuteSuspension,
  useGetAdminGroupBuyDetail,
  useHidePost,
  useKeepPostHidden,
  useNoticeSuspension,
  useRejectOpen,
  useUnhidePost,
  useWithdrawSuspension,
} from "@/features/groupBuy/hooks/useAdminGroupBuy";
import { useGroupBuyTasks } from "@/features/groupBuy/hooks/useGroupBuyTasks";
import { adminGroupBuyService } from "@/features/groupBuy/services/adminGroupBuyService";
import { toHistoryEntries } from "@/features/groupBuy/utils/history";
import {
  hasOpened,
  isPostExposureSuspended,
  isSelling,
  settlementTransferred,
  taskOf,
  type Detail,
} from "@/features/groupBuy/utils/view";
import { useState, type ReactNode } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

type DialogKind =
  | "approveOpen"
  | "rejectOpen"
  | "hide"
  | "keepHidden"
  | "suspend"
  | "execute"
  | "withdraw"
  | "approveRequest"
  | "rejectRequest";

/** 오른쪽 위 — 지금 단계. 중단 · 해지로 끝나면 검정 한 단어 */
function Progress({ detail }: { detail: Detail }) {
  const { status } = detail.groupBuy;
  if (status === "SUSPENDED" || status === "TERMINATED") {
    return (
      <p className="shrink-0 text-[13px] font-semibold text-sz-n-900">
        {status === "SUSPENDED" ? "중단" : "해지"}
      </p>
    );
  }
  const current = settlementTransferred(detail)
    ? 3
    : status === "ENDED"
      ? 2
      : isSelling(detail)
        ? 1
        : 0;
  return (
    <StepTrail
      steps={[
        "시작 전",
        status === "SUSPENSION_SCHEDULED" ? "중단 예정" : "판매 중",
        "주문 완료",
        "정산",
      ]}
      current={current}
    />
  );
}

/** 공구 상세(시안 17) — 왼쪽 소비자가 보는 게시물과 판매 현황, 오른쪽 지금 할 일과 공구 정보 */
export default function GroupBuyDetail() {
  const { id } = useParams<{ id: string }>();
  const groupBuyId = Number(id);
  const { data, isError, refetch } = useGetAdminGroupBuyDetail(groupBuyId);

  if (!data) {
    return (
      <>
        <DetailTitleBar
          title="공구"
          listPath={GROUP_BUY_LIST_PATH}
          backLabel="공구 목록으로"
        />
        <SplitPanel layout="single">
          {isError || !(groupBuyId > 0) ? (
            <PanelEmpty
              title="공구를 불러오지 못했습니다"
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
  // 다음 공구로 넘어가면 창 · 탭 · 스크롤을 새로 시작한다
  return <Loaded key={groupBuyId} detail={data} onRefetch={refetch} />;
}

/** 판매 중이면 판매부터 보인다. 게시물을 읽고 판단할 일이 있으면 게시물부터 */
function firstTab(detail: Detail): DetailTab {
  return hasOpened(detail) &&
    detail.groupBuy.status !== "SUSPENSION_SCHEDULED" &&
    !(isSelling(detail) && isPostExposureSuspended(detail.post.status))
    ? "sales"
    : "post";
}

function Loaded(props: { detail: Detail; onRefetch: () => unknown }) {
  const { detail, onRefetch } = props;
  const { groupBuy, permissions, timeline, activeRequest, adminSuspension } =
    detail;
  const { groupBuyId, title, status } = groupBuy;
  const titleObject = `${title}${objectParticle(title)}`;
  const navigate = useNavigate();
  const { state } = useLocation();
  const tasks = useGroupBuyTasks("");

  const [pickedTab, setPickedTab] = useState(() => firstTab(detail));
  const tab = hasOpened(detail) ? pickedTab : "post";
  const [dialog, setDialog] = useState<DialogKind | null>(null);
  const closeDialog = () => setDialog(null);

  const approveOpen = useApproveOpen();
  const rejectOpen = useRejectOpen();
  const hidePost = useHidePost();
  const unhidePost = useUnhidePost();
  const keepHidden = useKeepPostHidden();
  const notice = useNoticeSuspension();
  const emergency = useEmergencySuspend();
  const execute = useExecuteSuspension();
  const withdraw = useWithdrawSuspension();
  const decide = useDecideRequest();

  /** 처리할 일이었으면 다음 할 일을 열고(없으면 목록), 아니면 이 자리에 머문다 */
  const finish = (message: string, description?: string) => {
    closeDialog();
    const ids = [...new Set(tasks.rows.map((row) => row.groupBuyId))];
    if (!ids.includes(groupBuyId)) {
      toast.success(message, { description });
      return;
    }
    const from = state as FromListState | null;
    const nextId = getNextTaskId(ids, groupBuyId);
    toast.success(message, {
      description,
      action: {
        label: "보기",
        onClick: () =>
          navigate(`${GROUP_BUY_LIST_PATH}/${groupBuyId}`, { state: from }),
      },
    });
    if (nextId) {
      navigate(`${GROUP_BUY_LIST_PATH}/${nextId}`, { state: from });
    } else {
      navigate(GROUP_BUY_LIST_PATH);
    }
  };

  const handleApproveOpen = () =>
    approveOpen.mutate(groupBuyId, {
      onSuccess: (result) =>
        finish(
          `${titleObject} 승인했습니다.`,
          result.status === "PREPARING"
            ? "준비 물량이 확보되면 열립니다."
            : undefined
        ),
    });

  /** 읽는 사이 본문이 바뀌었으면 새로 받아 다시 읽게 한다 */
  const handleRevisionError = (error: unknown, fallback: string) => {
    if (getApiErrorCode(error) !== "GROUP_BUY_POST_CHANGED_SINCE_VIEW") {
      toast.error(getApiErrorMessage(error) ?? fallback);
      return;
    }
    closeDialog();
    toast.info("그사이 인플루언서가 본문을 고쳤습니다.", {
      description: "바뀐 본문을 불러왔습니다. 다시 읽어 주세요.",
    });
    onRefetch();
  };

  const handleUnhide = () =>
    unhidePost.mutate(
      {
        groupBuyId,
        expectedRevisionNo: detail.post.latestRevisionNo ?? 0,
      },
      {
        onSuccess: () => finish(`${title}의 게시물을 다시 노출했습니다.`),
        onError: (error) =>
          handleRevisionError(error, "게시물을 다시 노출하지 못했습니다."),
      }
    );

  /** 누른 순간 창을 먼저 열어야 팝업으로 막히지 않는다. 실패한 이유는 공용 알림이 띄운다 */
  const openAttachment = async (attachmentId: number) => {
    const popup = window.open("", "_blank");
    try {
      const { url } = await adminGroupBuyService.getAppealAttachmentUrl(
        groupBuyId,
        attachmentId
      );
      if (popup) popup.location.href = url;
      else window.location.href = url;
    } catch {
      popup?.close();
    }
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
  if (activeRequest) {
    actions = (
      <PanelActions>
        {permissions.canRejectRequest &&
          openButton("요청 반려", "rejectRequest")}
        {permissions.canApproveRequest &&
          openButton(
            activeRequest.type === "SUSPEND" ? "중단 승인" : "조기 마감 승인",
            "approveRequest",
            true
          )}
      </PanelActions>
    );
  } else if (detail.openReview) {
    actions = (
      <PanelActions
        note={
          timeline.startOverdue
            ? "시작 시각이 지나 승인하면 바로 열립니다"
            : `승인하면 ${monthDayTime(timeline.startAt)}에 판매가 시작됩니다`
        }
      >
        {permissions.canRejectOpen && openButton("반려", "rejectOpen")}
        <button
          type="button"
          className={PANEL_BTN_PRIMARY}
          disabled={!permissions.canApproveOpen || approveOpen.isPending}
          onClick={() =>
            timeline.startOverdue
              ? setDialog("approveOpen")
              : handleApproveOpen()
          }
        >
          오픈 승인
        </button>
      </PanelActions>
    );
  } else if (adminSuspension && status === "SUSPENSION_SCHEDULED") {
    actions = (
      <PanelActions
        note={
          permissions.canExecuteSuspension ? (
            "중단 시각이 되었습니다"
          ) : (
            <span className="break-keep">
              {monthDayTime(adminSuspension.executeScheduledAt)}부터 중단할 수
              있습니다
            </span>
          )
        }
      >
        <button
          type="button"
          className={PANEL_BTN}
          disabled={!permissions.canExecuteSuspension}
          onClick={() => setDialog("execute")}
        >
          중단 집행
        </button>
        {permissions.canWithdrawSuspension &&
          openButton("중단 철회", "withdraw", true)}
      </PanelActions>
    );
  } else if (taskOf(detail) === "POST_FIX_REVIEW") {
    actions = (
      <PanelActions>
        {permissions.canUnhidePost &&
          openButton("노출 중지 유지", "keepHidden")}
        <button
          type="button"
          className={PANEL_BTN_PRIMARY}
          disabled={!permissions.canUnhidePost || unhidePost.isPending}
          onClick={handleUnhide}
        >
          다시 노출
        </button>
      </PanelActions>
    );
  }

  const dialogProps = { detail, onClose: closeDialog };
  const noteDialog = dialog === "approveRequest" || dialog === "rejectRequest";

  return (
    <>
      <DetailTitleBar
        title={title}
        listPath={GROUP_BUY_LIST_PATH}
        backLabel="공구 목록으로"
      >
        <Progress detail={detail} />
      </DetailTitleBar>

      <SplitPanel layout="detail">
        <PanelMain>
          <PostToolbar
            detail={detail}
            tab={tab}
            onChangeTab={setPickedTab}
            isUnhiding={unhidePost.isPending}
            onHide={() => setDialog("hide")}
            onUnhide={handleUnhide}
          />
          {tab === "post" ? (
            <PostPaper detail={detail} />
          ) : (
            <SalesBoard detail={detail} />
          )}
        </PanelMain>
        <PanelSide>
          <PanelSideBody>
            <GroupBuyStatus detail={detail} onOpenAttachment={openAttachment} />
            <GroupBuyInfo detail={detail} />
            <HistorySection items={toHistoryEntries(detail)} />
            {(permissions.canNoticeSuspension ||
              permissions.canEmergencySuspend) && (
              <PanelSection title="운영자 중단">
                <p className="mb-2 text-[13px] leading-5 text-sz-n-900">
                  법이나 약관을 어긴 공구를 운영팀이 멈춥니다.
                </p>
                {openButton("운영자 중단", "suspend")}
              </PanelSection>
            )}
          </PanelSideBody>
          {actions}
        </PanelSide>
      </SplitPanel>

      {dialog === "approveOpen" && (
        <OpenApproveDialog
          {...dialogProps}
          isSubmitting={approveOpen.isPending}
          onConfirm={handleApproveOpen}
        />
      )}
      {dialog === "rejectOpen" && (
        <OpenRejectDialog
          {...dialogProps}
          isSubmitting={rejectOpen.isPending}
          onConfirm={(body) =>
            rejectOpen.mutate(
              { groupBuyId, body },
              { onSuccess: () => finish(`${title}의 게시물을 반려했습니다.`) }
            )
          }
        />
      )}
      {dialog === "hide" && (
        <HidePostDialog
          {...dialogProps}
          isSubmitting={hidePost.isPending}
          onConfirm={(body) =>
            hidePost.mutate(
              { groupBuyId, body },
              {
                onSuccess: (result) =>
                  finish(
                    `${title}의 게시물 노출을 중지했습니다.`,
                    result.revisionAdvanced
                      ? "그사이 인플루언서가 본문을 고쳤습니다. 바뀐 본문을 확인해 주세요."
                      : undefined
                  ),
              }
            )
          }
        />
      )}
      {dialog === "keepHidden" && (
        <HidePostDialog
          {...dialogProps}
          isKeeping
          isSubmitting={keepHidden.isPending}
          onConfirm={({ reasonCode, detail: text, observedRevisionNo }) =>
            keepHidden.mutate(
              {
                groupBuyId,
                body: {
                  reasonCode,
                  detail: text,
                  expectedRevisionNo: observedRevisionNo ?? 0,
                },
              },
              {
                onSuccess: () =>
                  finish(`${title}의 게시물 노출 중지를 유지했습니다.`),
                onError: (error) =>
                  handleRevisionError(
                    error,
                    "게시물 노출 중지를 유지하지 못했습니다."
                  ),
              }
            )
          }
        />
      )}
      {dialog === "suspend" && (
        <SuspendDialog
          {...dialogProps}
          isSubmitting={notice.isPending || emergency.isPending}
          onNotice={(body) =>
            notice.mutate(
              { groupBuyId, body },
              {
                onSuccess: () => finish(`${title}의 중단 예고를 보냈습니다.`),
              }
            )
          }
          onEmergency={(body) =>
            emergency.mutate(
              { groupBuyId, body },
              { onSuccess: () => finish(`${titleObject} 중단했습니다.`) }
            )
          }
        />
      )}
      {dialog === "execute" && (
        <NoteDialog
          {...dialogProps}
          kind="execute"
          isSubmitting={execute.isPending}
          onConfirm={(executionNote) =>
            execute.mutate(
              { groupBuyId, executionNote },
              { onSuccess: () => finish(`${titleObject} 중단했습니다.`) }
            )
          }
        />
      )}
      {dialog === "withdraw" && (
        <WithdrawDialog
          {...dialogProps}
          isSubmitting={withdraw.isPending}
          onConfirm={(body) =>
            withdraw.mutate(
              { groupBuyId, body },
              { onSuccess: () => finish(`${title}의 중단을 철회했습니다.`) }
            )
          }
        />
      )}
      {noteDialog && activeRequest && (
        <NoteDialog
          {...dialogProps}
          kind={dialog}
          isSubmitting={decide.isPending}
          onConfirm={(decisionReason) =>
            decide.mutate(
              {
                groupBuyId,
                requestId: activeRequest.requestId,
                decision: dialog === "approveRequest" ? "approve" : "reject",
                decisionReason,
              },
              {
                onSuccess: () =>
                  finish(
                    dialog === "rejectRequest"
                      ? `${title}의 ${activeRequest.type === "SUSPEND" ? "중단" : "조기 마감"} 요청을 반려했습니다.`
                      : `${titleObject} ${activeRequest.type === "SUSPEND" ? "중단" : "마감"}했습니다.`
                  ),
              }
            )
          }
        />
      )}
    </>
  );
}
