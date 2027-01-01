import { DueText } from "@/common/components/Panel/DueText";
import {
  SideGroup,
  SideList,
  SideNote,
  SideRow,
} from "@/common/components/Panel/SideList";
import { parseServerDateTime } from "@/common/utils/formatDate";
import { STATUS_LABEL } from "@/features/post/constants/params";
import type { AdminPostListItem } from "@/features/post/types";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/** 정사각형 칸 안에 자르지 않고 전체를 넣는다 */
function Thumbnail(props: { url: string | null; className: string }) {
  return (
    <span
      className={cn(
        "block shrink-0 overflow-hidden rounded-[4px] bg-sz-n-100",
        props.className
      )}
    >
      {props.url && (
        <img src={props.url} alt="" className="size-full object-contain" />
      )}
    </span>
  );
}

function Row(props: {
  post: AdminPostListItem;
  isLarge?: boolean;
  isOn: boolean;
  onSelect: (postId: number) => void;
  /** 쇼룸명 다음에 적는 회색 글 */
  notes: Array<string | null>;
  right: ReactNode;
}) {
  const { post, isLarge = false, isOn, onSelect, notes, right } = props;
  return (
    <SideRow
      isOn={isOn}
      onSelect={() => onSelect(post.postId)}
      className={cn(
        "flex items-center gap-3 px-5",
        isLarge ? "py-2.5" : "py-[9px]",
        isOn ? "bg-sz-accent-50" : "hover:bg-sz-n-50"
      )}
    >
      <Thumbnail
        url={post.thumbnailUrl}
        className={isLarge ? "size-20" : "size-12"}
      />
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            "text-[14px] leading-[21px] text-sz-n-900",
            isLarge ? "line-clamp-2 break-keep" : "block truncate"
          )}
        >
          {post.groupBuy?.postTitle ?? post.contentPreview ?? "본문 없음"}
        </span>
        <span className="flex items-center gap-2 pt-0.5 text-[12px] leading-[19px] tabular-nums text-sz-n-600">
          <span className="truncate">{post.showroomName}</span>
          {notes.filter(Boolean).map((note) => (
            <span key={note} className="shrink-0">
              {note}
            </span>
          ))}
          <span className="ml-auto shrink-0 text-sz-n-900">{right}</span>
        </span>
      </span>
    </SideRow>
  );
}

const monthDay = (at: string | null) =>
  at ? parseServerDateTime(at).format("MM.DD") : null;

/** 시안 11 A1 왼쪽 — 처리할 게시물(기한 순)과 처리한 게시물 */
export function PostTaskList(props: {
  tasks: Array<AdminPostListItem>;
  taskCount: number;
  done: Array<AdminPostListItem>;
  selectedId: number | null;
  onSelect: (postId: number) => void;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
}) {
  const { tasks, taskCount, done, selectedId, onSelect, ...scroll } = props;
  return (
    <SideList scrollKey="tasks" {...scroll}>
      <SideGroup title="처리할 게시물" count={taskCount}>
        {tasks.length === 0 && (
          <p className="px-5 pb-3.5 pt-1 text-[13px] leading-5 text-sz-n-600">
            처리할 게시물이 없습니다
          </p>
        )}
        {tasks.map((post) => (
          <Row
            key={post.postId}
            post={post}
            isOn={post.postId === selectedId}
            onSelect={onSelect}
            notes={[
              post.groupBuy ? "공구" : null,
              post.monitoringStatus === "UNDER_REVIEW"
                ? "이의 신청"
                : `신고 ${post.pendingReportCount.toLocaleString()}`,
            ]}
            right={
              <DueText
                dueAt={
                  post.monitoringStatus === "UNDER_REVIEW"
                    ? post.reviewDueAt
                    : post.reportDueAt
                }
                unit="business"
              />
            }
          />
        ))}
      </SideGroup>
      {done.length > 0 && (
        <SideGroup title="처리한 게시물">
          {done.map((post) => (
            <Row
              key={post.postId}
              post={post}
              isOn={post.postId === selectedId}
              onSelect={onSelect}
              notes={[post.groupBuy ? "공구" : null]}
              right={
                post.handled &&
                `${post.handled.label} · ${monthDay(post.handled.at)}`
              }
            />
          ))}
        </SideGroup>
      )}
    </SideList>
  );
}

/** 시안 11 D1 왼쪽 — 최신순. 게시 중이 아닌 것만 상태를 적는다 */
export function PostFeedList(props: {
  posts: Array<AdminPostListItem>;
  selectedId: number | null;
  onSelect: (postId: number) => void;
  emptyText: string;
  scrollKey: string;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
}) {
  const { posts, selectedId, onSelect, emptyText, ...scroll } = props;
  return (
    <SideList {...scroll}>
      {posts.length === 0 && <SideNote>{emptyText}</SideNote>}
      {posts.map((post) => {
        const { monitoringStatus: status } = post;
        const isTask = status === "REPORTED" || status === "UNDER_REVIEW";
        return (
          <Row
            key={post.postId}
            post={post}
            isLarge
            isOn={post.postId === selectedId}
            onSelect={onSelect}
            notes={[post.groupBuy ? "공구" : null, monthDay(post.publishedAt)]}
            right={
              status !== "PUBLISHED" && (
                <span
                  className={
                    isTask ? "font-semibold text-sz-warning-text" : undefined
                  }
                >
                  {status === "REPORTED"
                    ? `신고 ${post.pendingReportCount.toLocaleString()}`
                    : STATUS_LABEL[status]}
                </span>
              )
            }
          />
        );
      })}
    </SideList>
  );
}
