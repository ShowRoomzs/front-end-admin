import { DueLabel } from "@/common/components/Panel/DueText";
import { PanelList } from "@/common/components/Panel/PanelList";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import { PanelToolbar } from "@/common/components/Panel/PanelToolbar";
import { PANEL_BTN_SM } from "@/common/components/Panel/panelStyle";
import type { DueInfo } from "@/common/utils/dueText";
import { ReviewEmpty } from "@/features/review/components/ReviewShell";
import type { ReviewList } from "@/features/review/hooks/useReviewList";
import type { useReviewNavigation } from "@/features/review/hooks/useReviewNavigation";
import type { ReviewCounts, ReviewTab } from "@/features/review/types";
import { useEffect } from "react";
import type { ReactNode } from "react";

const TABS: Array<{
  value: ReviewTab;
  label: string;
  count: keyof ReviewCounts;
}> = [
  { value: "PENDING", label: "처리할 일", count: "pending" },
  { value: "APPROVED", label: "승인", count: "approved" },
  { value: "REJECTED", label: "반려", count: "rejected" },
  { value: "ALL", label: "전체", count: "all" },
];

const EMPTY_LABEL: Record<Exclude<ReviewTab, "PENDING">, string> = {
  APPROVED: "승인한",
  REJECTED: "반려한",
  ALL: "들어온",
};

export interface ReviewListRow {
  id: number;
  name: string;
  /** 첫 줄 오른쪽 — 처리하기 전의 기한 */
  deadline: DueInfo | null;
  /** 처리한 신청의 첫 줄 오른쪽 — 「09.09 반려」 */
  processed?: string | null;
  /** 둘째 줄 — 「법인사업자 · 09.16 신청」 */
  meta: Array<string>;
}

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

  const getPlaceholder = () => {
    if (list.isError) {
      return (
        <PanelEmpty
          action={
            <button
              type="button"
              className={PANEL_BTN_SM}
              onClick={list.refetch}
            >
              다시 시도
            </button>
          }
        >
          목록을 불러오지 못했습니다
        </PanelEmpty>
      );
    }
    if (list.isLoading) {
      return <PanelEmpty>불러오는 중</PanelEmpty>;
    }
    if (keyword) {
      return (
        <PanelEmpty
          title="검색 결과가 없습니다"
          action={
            <button
              type="button"
              className={PANEL_BTN_SM}
              onClick={() => go(null, { status: tab, keyword: "" })}
            >
              검색어 지우기
            </button>
          }
        />
      );
    }
    return (
      <PanelEmpty
        title={
          tab === "PENDING"
            ? "처리할 일이 없습니다"
            : `${EMPTY_LABEL[tab]} ${noun}이 없습니다`
        }
      />
    );
  };

  return (
    <>
      <PanelToolbar
        tabs={TABS.map(({ value, label, count }) => ({
          value,
          label,
          count: list.counts?.[count],
        }))}
        value={tab}
        onChange={(next) => go(null, { status: next })}
      />
      {filter}
      <PanelList
        // 읽지 못했거나 읽는 중이면 앞 목록 대신 안내를 보인다
        rows={
          list.isError || list.isLoading
            ? []
            : rows.map((row) => ({
                id: row.id,
                name: row.name,
                right: row.deadline ? (
                  <DueLabel due={row.deadline} />
                ) : (
                  row.processed
                ),
                meta: row.meta,
              }))
        }
        selectedId={selectedId}
        onSelect={(id) => go(id, { status: tab })}
        placeholder={getPlaceholder()}
        hasMore={list.hasMore && !list.isError && !list.isLoading}
        isLoadingMore={list.isLoadingMore}
        onLoadMore={list.loadMore}
      />
    </>
  );
}

/** 열 신청이 없을 때 */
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
    return <ReviewEmpty />;
  }
  if (keyword) {
    return (
      <ReviewEmpty title={`선택한 ${noun}이 없습니다`}>
        {searchHint}
      </ReviewEmpty>
    );
  }
  if (tab === "PENDING" && !list.isError) {
    return (
      <ReviewEmpty title="모두 처리했습니다">
        새 {noun}이 들어오면 여기에 표시됩니다.
      </ReviewEmpty>
    );
  }
  return <ReviewEmpty title={`선택한 ${noun}이 없습니다`} />;
}

/** 신청을 읽는 중이거나 읽지 못했을 때 */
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
    <ReviewEmpty
      title={`${noun}을 불러오지 못했습니다`}
      action={
        <button type="button" className={PANEL_BTN_SM} onClick={onRetry}>
          다시 시도
        </button>
      }
    />
  );
}
