import { ReviewEmpty } from "@/features/review/components/ReviewShell";
import { REVIEW_BTN_SM } from "@/features/review/constants/style";
import type { ReviewCounts, ReviewTab } from "@/features/review/types";
import type { ReviewDeadline } from "@/features/review/utils/deadline";
import { cn } from "@/lib/utils";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

const TABS: Array<{ value: ReviewTab; label: string; count: keyof ReviewCounts }> =
  [
    { value: "PENDING", label: "대기", count: "pending" },
    { value: "APPROVED", label: "승인", count: "approved" },
    { value: "REJECTED", label: "반려", count: "rejected" },
    { value: "ALL", label: "전체", count: "all" },
  ];

const TAB_FOCUS =
  "rounded-[4px] outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sz-accent-500";

const DEADLINE_CLASS: Record<ReviewDeadline["tone"], string> = {
  normal: "text-sz-n-600",
  near: "font-semibold text-sz-warning-text",
  over: "font-semibold text-sz-danger-text",
};

/** 기한 글자 — 기본 회색, 오늘 · 다음 영업일은 노랑, 지나면 빨강 */
export function DeadlineText({ deadline }: { deadline: ReviewDeadline }) {
  return (
    <span className={cn("shrink-0", DEADLINE_CLASS[deadline.tone])}>
      {deadline.text}
    </span>
  );
}

/** 시안 `.tb0` — 대기 · 승인 · 반려 · 전체 */
export function ReviewTabs(props: {
  tab: ReviewTab;
  counts: ReviewCounts | undefined;
  onChange: (tab: ReviewTab) => void;
}) {
  const { tab, counts, onChange } = props;
  return (
    <div
      role="tablist"
      aria-label="처리 상태"
      className="flex h-[46px] shrink-0 items-center gap-4 border-b border-sz-n-200 px-4 text-[13px]"
    >
      {TABS.map((item) => {
        const isOn = item.value === tab;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={isOn}
            onClick={() => onChange(item.value)}
            className={cn(
              TAB_FOCUS,
              isOn
                ? "font-semibold text-sz-accent-600"
                : "text-sz-n-600 underline-offset-[5px] hover:text-sz-n-900 hover:underline"
            )}
          >
            {item.label}{" "}
            <b className={cn("font-semibold", !isOn && "text-sz-n-900")}>
              {counts ? counts[item.count] : ""}
            </b>
          </button>
        );
      })}
    </div>
  );
}

export interface ReviewListRow {
  id: number;
  name: string;
  /** 첫 줄 오른쪽 — 대기 중일 때의 기한 */
  deadline: ReviewDeadline | null;
  /** 둘째 줄 왼쪽 · 오른쪽 */
  meta: ReactNode;
  date: ReactNode;
  /** 처리한 신청의 첫 줄 오른쪽 — 「09.09 반려」 */
  processed?: ReactNode;
}

/** 시안 `.sc` + `.li0` — 신청 목록. 아래로 내리면 이어서 불러온다 */
export function ReviewRows(props: {
  rows: Array<ReviewListRow>;
  selectedId: number | null;
  onSelect: (id: number) => void;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
  /** 빈 목록 안내 */
  empty: ReactNode;
}) {
  const {
    rows,
    selectedId,
    onSelect,
    isLoading,
    isError,
    onRetry,
    hasMore,
    isLoadingMore,
    onLoadMore,
    empty,
  } = props;

  const selectedRef = useRef<HTMLButtonElement>(null);
  const isSelectedLoaded = rows.some((row) => row.id === selectedId);
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "nearest" });
  }, [selectedId, isSelectedLoaded]);

  const moreRef = useRef<HTMLDivElement>(null);
  const canLoadMore = hasMore && !isLoadingMore;
  useEffect(() => {
    const target = moreRef.current;
    if (!target || !canLoadMore) {
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        onLoadMore();
      }
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [canLoadMore, onLoadMore]);

  if (isError) {
    return (
      <ReviewEmpty>
        <span>목록을 불러오지 못했습니다</span>
        <button type="button" className={REVIEW_BTN_SM} onClick={onRetry}>
          다시 시도
        </button>
      </ReviewEmpty>
    );
  }
  if (isLoading) {
    return <ReviewEmpty>불러오는 중</ReviewEmpty>;
  }
  if (rows.length === 0 && !hasMore) {
    return <div className="flex min-h-0 flex-1 flex-col pb-10">{empty}</div>;
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      {rows.map((row) => {
        const isOn = row.id === selectedId;
        return (
          <button
            key={row.id}
            ref={isOn ? selectedRef : undefined}
            type="button"
            aria-current={isOn ? "true" : undefined}
            onClick={() => onSelect(row.id)}
            className={cn(
              "block w-full border-b border-sz-n-200 px-4 py-[13px] text-left leading-5 outline-none hover:bg-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sz-accent-500",
              // 오른쪽 선을 덮어 내용과 이어져 보이게 한다
              isOn && "bg-white shadow-[1px_0_0_#fff]"
            )}
          >
            <span className="flex justify-between gap-2 text-[13px]">
              <b
                className={cn(
                  "truncate font-semibold",
                  isOn ? "text-sz-accent-600" : "text-sz-n-900"
                )}
              >
                {row.name}
              </b>
              <span className="shrink-0 text-[12px] text-sz-n-600">
                {row.deadline ? (
                  <DeadlineText deadline={row.deadline} />
                ) : (
                  row.processed
                )}
              </span>
            </span>
            <span className="flex justify-between gap-2 text-[12px] text-sz-n-600">
              <span className="truncate">{row.meta}</span>
              <span className="shrink-0">{row.date}</span>
            </span>
          </button>
        );
      })}
      {hasMore && (
        <div
          ref={moreRef}
          className="py-3 text-center text-[12px] text-sz-n-600"
        >
          불러오는 중
        </div>
      )}
    </div>
  );
}
