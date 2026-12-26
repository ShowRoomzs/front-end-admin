import {
  ReviewRows,
  ReviewTabs,
  type ReviewListRow,
} from "@/features/review/components/ReviewList";
import { ReviewEmpty } from "@/features/review/components/ReviewShell";
import { REVIEW_BTN_SM } from "@/features/review/constants/style";
import type { ReviewList } from "@/features/review/hooks/useReviewList";
import type { useReviewNavigation } from "@/features/review/hooks/useReviewNavigation";
import type { ReviewTab } from "@/features/review/types";
import { useEffect } from "react";
import type { ReactNode } from "react";

const EMPTY_LABEL: Record<ReviewTab, string> = {
  PENDING: "대기 중인",
  APPROVED: "승인한",
  REJECTED: "반려한",
  ALL: "들어온",
};

/** 왼쪽 칸 — 탭 · 목록 · 빈 목록. 주소에 신청이 없으면 맨 위 신청을 연다 */
export default function ReviewListPane<T>(props: {
  navigation: ReturnType<typeof useReviewNavigation>;
  tab: ReviewTab;
  list: ReviewList<T>;
  toRow: (item: T) => ReviewListRow;
  /** 「신청」 · 「요청」 */
  noun: string;
  /** 탭 아래 한 줄 더 거르기(05) */
  filter?: ReactNode;
}) {
  const { navigation, tab, list, toRow, noun, filter } = props;
  const { selectedId, keyword, go } = navigation;
  const rows = list.items.map(toRow);
  const firstId = rows[0]?.id;
  const shouldOpenFirst =
    selectedId === null && !list.isLoading && firstId !== undefined;

  /*
    고른 신청을 주소에 못 박는다. 「목록 맨 위」로만 두면 새로고침된 목록에 따라 보던 신청이 바뀌어
    다른 신청을 승인할 수 있다.
  */
  useEffect(() => {
    if (shouldOpenFirst) {
      go(firstId, { status: tab }, { replace: true });
    }
  }, [firstId, go, shouldOpenFirst, tab]);

  return (
    <>
      <ReviewTabs
        tab={tab}
        counts={list.counts}
        onChange={(next) => go(null, { status: next })}
      />
      {filter}
      <ReviewRows
        rows={rows}
        selectedId={selectedId}
        onSelect={(id) => go(id, { status: tab })}
        isLoading={list.isLoading}
        isError={list.isError}
        onRetry={list.refetch}
        hasMore={list.hasMore}
        isLoadingMore={list.isLoadingMore}
        onLoadMore={list.loadMore}
        empty={
          keyword ? (
            <ReviewEmpty title="검색 결과가 없습니다">
              <button
                type="button"
                className={REVIEW_BTN_SM}
                onClick={() => go(null, { status: tab, keyword: "" })}
              >
                검색어 지우기
              </button>
            </ReviewEmpty>
          ) : (
            <ReviewEmpty title={`${EMPTY_LABEL[tab]} ${noun}이 없습니다`} />
          )
        }
      />
    </>
  );
}

/** 오른쪽 칸 — 열 신청이 없을 때 */
export function ReviewDetailEmpty<T>(props: {
  tab: ReviewTab;
  keyword: string;
  list: ReviewList<T>;
  noun: string;
  /** 「다른 브랜드명으로 검색해 보세요.」 */
  searchHint: string;
}) {
  const { tab, keyword, list, noun, searchHint } = props;
  if (list.isLoading || list.items.length > 0) {
    return null;
  }
  if (keyword) {
    return (
      <ReviewEmpty title={`선택한 ${noun}이 없습니다`}>
        <span>{searchHint}</span>
      </ReviewEmpty>
    );
  }
  if (tab === "PENDING" && !list.isError) {
    return (
      <ReviewEmpty title="모두 처리했습니다">
        <span>새 {noun}이 들어오면 여기에 표시됩니다.</span>
      </ReviewEmpty>
    );
  }
  return <ReviewEmpty title={`선택한 ${noun}이 없습니다`} />;
}

/** 오른쪽 칸 — 신청을 읽는 중이거나 읽지 못했을 때 */
export function ReviewDetailStatus(props: {
  isError: boolean;
  onRetry: () => void;
  noun: string;
}) {
  const { isError, onRetry, noun } = props;
  if (!isError) {
    return <ReviewEmpty>불러오는 중</ReviewEmpty>;
  }
  return (
    <ReviewEmpty title={`${noun}을 불러오지 못했습니다`}>
      <button type="button" className={REVIEW_BTN_SM} onClick={onRetry}>
        다시 시도
      </button>
    </ReviewEmpty>
  );
}
