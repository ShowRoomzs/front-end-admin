import CreatorApplicationReview from "@/features/creator/components/CreatorApplicationReview/CreatorApplicationReview";
import { CREATOR_APPLICATION_LIST_QUERY_KEY } from "@/features/creator/constants/queryKey";
import { useGetCreatorApplicationDetail } from "@/features/creator/hooks/useGetCreatorApplicationDetail";
import {
  creatorService,
  type CreatorApplicationInfo,
} from "@/features/creator/services/creatorService";
import type { ReviewListRow } from "@/features/review/components/ReviewList";
import ReviewListPane, {
  ReviewDetailEmpty,
  ReviewDetailStatus,
} from "@/features/review/components/ReviewListPane";
import ReviewShell from "@/features/review/components/ReviewShell";
import { useReviewDeadline } from "@/features/review/hooks/useReviewDeadline";
import { useReviewList } from "@/features/review/hooks/useReviewList";
import {
  resolveReviewTab,
  useReviewNavigation,
} from "@/features/review/hooks/useReviewNavigation";
import type { ReviewTab } from "@/features/review/types";
import {
  formatMonthDay,
  formatSubmittedDate,
} from "@/features/review/utils/reviewDate";

const BASE_PATH = "/showroom/registration";
const NOUN = "신청";

const fetchPage = (params: {
  tab: ReviewTab;
  keyword: string;
  page: number;
  size: number;
}) => {
  const { tab, ...rest } = params;
  return creatorService.getCreatorApplicationList({
    ...rest,
    status: tab === "ALL" ? null : tab,
  });
};
const getId = (item: CreatorApplicationInfo) => item.applicationId;
const isPending = (item: CreatorApplicationInfo) => item.status === "PENDING";
const getSubmittedAt = (item: CreatorApplicationInfo) => item.appliedAt;
const getProcessedAt = (item: CreatorApplicationInfo) => item.processedAt;

function getMeta(item: CreatorApplicationInfo) {
  if (item.followerCount !== null) {
    return `팔로워 ${item.followerCount.toLocaleString()}명`;
  }
  // 반려 정보는 14일 뒤 파기되고, 파기되면 팔로워 수가 비어 온다
  return item.status === "REJECTED" ? "정보 파기됨" : "—";
}

/** 인플루언서 입점 심사(시안 03) — 왼쪽 신청 목록과 오른쪽 신청 내용이 한 화면이다 */
export default function CreatorApplicationReviewPage() {
  const navigation = useReviewNavigation(BASE_PATH);
  const { selectedId, requestedTab, keyword, go } = navigation;
  const {
    data: detail,
    isError: isDetailError,
    refetch,
  } = useGetCreatorApplicationDetail(selectedId);

  const tab = resolveReviewTab(requestedTab, detail?.status);
  const list = useReviewList({
    listKey: CREATOR_APPLICATION_LIST_QUERY_KEY,
    tab,
    keyword,
    fetchPage,
    getId,
    isPending,
    getSubmittedAt,
    getProcessedAt,
  });
  const getDeadline = useReviewDeadline();

  const toRow = (item: CreatorApplicationInfo): ReviewListRow => {
    const pending = isPending(item);
    return {
      id: item.applicationId,
      name: `@${item.accountId}`,
      deadline: pending ? getDeadline(item.appliedAt) : null,
      processed: pending
        ? null
        : `${formatMonthDay(item.processedAt)} ${item.status === "APPROVED" ? "승인" : "반려"}`,
      meta: getMeta(item),
      date: `${formatSubmittedDate(item.appliedAt, pending)} 신청`,
    };
  };

  return (
    <ReviewShell
      title="인플루언서 입점 심사"
      searchLabel="계정 아이디"
      keyword={keyword}
      onSearch={(next) => go(null, { status: tab, keyword: next })}
      list={
        <ReviewListPane
          navigation={navigation}
          tab={tab}
          list={list}
          toRow={toRow}
          noun={NOUN}
        />
      }
    >
      {selectedId === null ? (
        <ReviewDetailEmpty
          tab={tab}
          keyword={keyword}
          list={list}
          noun={NOUN}
          searchHint="다른 계정 아이디로 검색해 보세요."
        />
      ) : detail ? (
        <CreatorApplicationReview
          // 신청이 바뀌면 열린 창 · 적던 사유를 비운다
          key={detail.applicationId}
          detail={detail}
          deadline={getDeadline(detail.appliedAt)}
          tab={tab}
          pendingIds={list.pendingItems.map(getId)}
          removePending={list.removePending}
          navigation={navigation}
        />
      ) : (
        <ReviewDetailStatus
          isError={isDetailError}
          onRetry={() => void refetch()}
          noun={NOUN}
        />
      )}
    </ReviewShell>
  );
}
