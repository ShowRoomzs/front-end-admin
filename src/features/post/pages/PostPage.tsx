import { DialogSelect } from "@/common/components/Dialog/ActionDialog";
import {
  PageTitleBar,
  PanelSearch,
} from "@/common/components/Panel/PageTitleBar";
import { PanelSide } from "@/common/components/Panel/PanelSide";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import { PanelToolbar } from "@/common/components/Panel/PanelToolbar";
import { SideNote } from "@/common/components/Panel/SideList";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import { LINK_CLASS, PANEL_BTN } from "@/common/components/Panel/panelStyle";
import { useListUrlState } from "@/common/hooks/useListUrlState";
import { getApiError } from "@/common/utils/apiError";
import { DEV_MOCK_ENABLED } from "@/common/utils/devMock";
import { getNextTaskId } from "@/common/utils/nextTask";
import PostContent from "@/features/post/components/PostContent";
import {
  PostFeedList,
  PostTaskList,
} from "@/features/post/components/PostList";
import PostSide from "@/features/post/components/PostSide";
import {
  POST_URL_DEFAULTS,
  STATUS_FILTERS,
} from "@/features/post/constants/params";
import {
  usePostDetail,
  usePostFeed,
  usePostSummary,
  usePostTasks,
} from "@/features/post/hooks/usePostQueries";
import type { PostMonitoringTab } from "@/features/post/types";
import { Navigate, useParams } from "react-router-dom";

const FILTER_TABS = STATUS_FILTERS.filter(
  (option): option is { value: PostMonitoringTab; label: string } =>
    !option.isUnavailable
);

/** 게시물(시안 11) — 목록 · 소비자가 보는 모습 · 신고와 처리를 한 화면에 */
export default function PostPage() {
  const { params, selectedParam, setParams, select } =
    useListUrlState(POST_URL_DEFAULTS);
  const { keyword, showroomId, kind } = params;
  // 쇼룸 하나로 들어오거나 검색하면 늘 「전체」에서 보여 준다
  const isAll = params.view === "all" || keyword !== "" || showroomId !== "";
  const tab =
    FILTER_TABS.find((option) => option.value === params.status)?.value ??
    "ALL";

  const { data: summary } = usePostSummary();
  const taskList = usePostTasks(!isAll);
  const feed = usePostFeed({ kind, tab, keyword, showroomId }, isAll);
  const list = isAll ? feed : taskList;
  const ids = (isAll ? feed.rows : [...taskList.tasks, ...taskList.done]).map(
    (post) => post.postId
  );

  const selectedId =
    selectedParam ?? (list.isLoading ? null : (ids[0] ?? null));
  const detail = usePostDetail(selectedId);
  const post = detail.data;

  /** 처리할 게시물이 남아 있으면 그것을 연다. 「전체」에서는 그 게시물에 머문다 */
  const handleDone = (postId: number) => {
    if (isAll) return;
    select(
      getNextTaskId(
        taskList.tasks.map((item) => item.postId),
        postId
      )
    );
  };

  const showAll = (patch: Partial<typeof POST_URL_DEFAULTS>) =>
    setParams({
      view: "all",
      keyword: "",
      showroomId: "",
      kind: "",
      status: "ALL",
      ...patch,
    });

  const emptyText = keyword
    ? `「${keyword}」에 맞는 게시물이 없습니다`
    : tab !== "ALL" || kind || showroomId
      ? "조건에 맞는 게시물이 없습니다"
      : "게시물이 없습니다";
  const showroomName = showroomId ? feed.rows[0]?.showroomName : null;

  return (
    <>
      <PageTitleBar title="게시물">
        <PanelSearch
          key={keyword}
          keyword={keyword}
          placeholder="쇼룸명 · 본문 검색"
          ariaLabel="게시물 검색"
          onSearch={(next) => showAll({ keyword: next })}
        />
      </PageTitleBar>
      <SplitPanel layout="three">
        <PanelMain>
          <PanelToolbar
            tabs={[
              {
                value: "",
                label: "신고 · 이의 신청",
                count: summary?.actionRequired,
              },
              { value: "all", label: "전체", count: summary?.all },
            ]}
            value={isAll ? "all" : ""}
            onChange={(view) => showAll({ view })}
          />
          {isAll && (
            <div className="flex h-14 shrink-0 items-center gap-2 border-b border-sz-n-200 px-5">
              <DialogSelect
                aria-label="종류"
                value={kind}
                className="w-auto min-w-0 flex-1"
                onChange={(event) => setParams({ kind: event.target.value })}
              >
                {/* 서버가 일반 게시물만 내려 준다(AJ-38) */}
                <option value="">일반 게시물</option>
                <option value="GROUP_BUY" disabled={!DEV_MOCK_ENABLED}>
                  공구 게시물{DEV_MOCK_ENABLED ? "" : " (준비 중)"}
                </option>
              </DialogSelect>
              <DialogSelect
                aria-label="상태"
                value={tab}
                className="w-auto min-w-0 flex-1"
                onChange={(event) => setParams({ status: event.target.value })}
              >
                {STATUS_FILTERS.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                    disabled={option.isUnavailable}
                  >
                    {option.label}
                    {option.isUnavailable && " (준비 중)"}
                  </option>
                ))}
              </DialogSelect>
            </div>
          )}
          {showroomId && (
            <p className="flex shrink-0 items-center justify-between gap-2 border-b border-sz-n-200 px-5 py-2.5 text-[13px] leading-5 text-sz-n-900">
              <span className="truncate">
                {showroomName ?? "쇼룸"}의 게시물
              </span>
              <button
                type="button"
                className={`${LINK_CLASS} shrink-0`}
                onClick={() => showAll({})}
              >
                모두 보기
              </button>
            </p>
          )}
          {list.isLoading ? (
            <SideNote>불러오는 중</SideNote>
          ) : list.isError ? (
            <PanelEmpty
              title="불러오지 못했습니다"
              action={
                <button
                  type="button"
                  className={PANEL_BTN}
                  onClick={list.refetch}
                >
                  다시 시도
                </button>
              }
            />
          ) : isAll ? (
            <PostFeedList
              posts={feed.rows}
              selectedId={selectedId}
              onSelect={select}
              emptyText={emptyText}
              scrollKey={[tab, kind, keyword, showroomId].join("|")}
              hasMore={feed.hasMore}
              isLoadingMore={feed.isLoadingMore}
              onLoadMore={feed.loadMore}
            />
          ) : (
            <PostTaskList
              tasks={taskList.tasks}
              done={taskList.done}
              selectedId={selectedId}
              onSelect={select}
            />
          )}
        </PanelMain>
        {post && post.postId === selectedId ? (
          <>
            <PanelMain hasLeftLine>
              <PostContent key={post.postId} post={post} />
            </PanelMain>
            <PanelSide>
              <PostSide
                key={post.postId}
                post={post}
                isTaskView={!isAll}
                onShowTask={() => {
                  setParams({ ...POST_URL_DEFAULTS }, post.postId);
                }}
                onDone={handleDone}
              />
            </PanelSide>
          </>
        ) : (
          <>
            <PanelMain hasLeftLine>
              {detail.isError ? (
                <PanelEmpty>
                  {getApiError(detail.error).status === 404
                    ? "없는 게시물입니다"
                    : "불러오지 못했습니다"}
                </PanelEmpty>
              ) : (
                selectedId !== null && <PanelEmpty>불러오는 중</PanelEmpty>
              )}
            </PanelMain>
            <PanelSide>{null}</PanelSide>
          </>
        )}
      </SplitPanel>
    </>
  );
}

/** 옛 상세 주소 — 그 게시물을 연 채로 보여 준다 */
export function PostLinkRedirect() {
  const { postId } = useParams();
  return <Navigate to={`/monitoring/posts?sel=${postId}`} replace />;
}
