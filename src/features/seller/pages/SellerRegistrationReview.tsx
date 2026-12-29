import { useReviewDeadline } from "@/features/review/hooks/useReviewDeadline";
import { useReviewList } from "@/features/review/hooks/useReviewList";
import {
  resolveReviewTab,
  useReviewNavigation,
} from "@/features/review/hooks/useReviewNavigation";
import type { ReviewListRow } from "@/features/review/components/ReviewList";
import ReviewListPane, {
  ReviewDetailEmpty,
  ReviewDetailStatus,
} from "@/features/review/components/ReviewListPane";
import ReviewShell from "@/features/review/components/ReviewShell";
import type { ReviewTab } from "@/features/review/types";
import {
  formatMonthDay,
  formatSubmittedDate,
} from "@/features/review/utils/reviewDate";
import SellerApplicationReview from "@/features/seller/components/SellerApplicationReview/SellerApplicationReview";
import { SELLER_REGISTRATION_LIST_QUERY_KEY } from "@/features/seller/constants/queryKey";
import { useGetSellerRegistrationDetail } from "@/features/seller/hooks/useGetSellerRegistrationDetail";
import {
  sellerService,
  type SellerRegistrationInfo,
} from "@/features/seller/services/sellerService";

const BASE_PATH = "/market/registration";
const NOUN = "신청";

const fetchPage = (params: {
  tab: ReviewTab;
  keyword: string;
  page: number;
  size: number;
}) => {
  const { tab, ...rest } = params;
  return sellerService.getSellerRegistrationList({
    ...rest,
    status: tab === "ALL" ? null : tab,
  });
};
const getId = (item: SellerRegistrationInfo) => item.applicationId;
const isPending = (item: SellerRegistrationInfo) => item.status === "PENDING";
const getSubmittedAt = (item: SellerRegistrationInfo) => item.createdAt;
const getProcessedAt = (item: SellerRegistrationInfo) => item.processedAt;

/** 브랜드 입점 심사(시안 02) — 왼쪽 신청 목록과 오른쪽 신청 내용이 한 화면이다 */
export default function SellerRegistrationReview() {
  const navigation = useReviewNavigation(BASE_PATH);
  const { selectedId, requestedTab, keyword, go } = navigation;
  const {
    data: detail,
    isError: isDetailError,
    refetch,
  } = useGetSellerRegistrationDetail(selectedId);

  const tab = resolveReviewTab(requestedTab, detail?.status);
  const list = useReviewList({
    listKey: SELLER_REGISTRATION_LIST_QUERY_KEY,
    tab,
    keyword,
    fetchPage,
    getId,
    isPending,
    getSubmittedAt,
    getProcessedAt,
  });
  const getDeadline = useReviewDeadline();

  const toRow = (item: SellerRegistrationInfo): ReviewListRow => {
    const pending = isPending(item);
    return {
      id: item.applicationId,
      name: item.marketName,
      deadline: pending ? getDeadline(item.createdAt) : null,
      processed: pending
        ? null
        : `${formatMonthDay(item.processedAt)} ${item.status === "APPROVED" ? "승인" : "반려"}`,
      meta:
        item.status === "REJECTED" ? "정보 파기됨" : (item.businessType ?? "—"),
      date: `${formatSubmittedDate(item.createdAt, pending)} 신청`,
    };
  };

  return (
    <ReviewShell
      title="브랜드 입점 심사"
      searchLabel="브랜드명"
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
          searchHint="다른 브랜드명으로 검색해 보세요."
        />
      ) : detail ? (
        <SellerApplicationReview
          // 신청이 바뀌면 보던 서류 · 열린 창 · 적던 사유를 비운다
          key={detail.applicationId}
          detail={detail}
          loadedRow={list.items.find(
            (item) => item.applicationId === detail.applicationId
          )}
          deadline={getDeadline(detail.applicationDate)}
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
