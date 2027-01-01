import ChangeRequestReview from "@/features/changeRequest/components/ChangeRequestReview/ChangeRequestReview";
import { CHANGE_REQUESTER_LABELS } from "@/features/changeRequest/constants/params";
import { CHANGE_REQUEST_LIST_QUERY_KEY } from "@/features/changeRequest/constants/queryKey";
import { useGetChangeRequestDetail } from "@/features/changeRequest/hooks/useGetChangeRequestDetail";
import { useGetRequesterTypeCounts } from "@/features/changeRequest/hooks/useGetRequesterTypeCounts";
import {
  changeRequestService,
  type ChangeRequesterType,
  type ChangeRequestInfo,
} from "@/features/changeRequest/services/changeRequestService";
import { getTypeLabel } from "@/features/changeRequest/utils/requester";
import ReviewListPane, {
  ReviewDetailEmpty,
  ReviewDetailStatus,
  type ReviewListRow,
} from "@/features/review/components/ReviewListPane";
import ReviewShell, {
  ReviewEmpty,
} from "@/features/review/components/ReviewShell";
import { useFormatDue } from "@/common/hooks/useDue";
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
import { cn } from "@/lib/utils";
import { useCallback } from "react";

const BASE_PATH = "/market/change-requests";
const NOUN = "요청";

/** 주소의 나눠 보기 값 — `?requester=BRAND` */
const REQUESTER_PARAM = "requester";
const REQUESTER_TYPES: ReadonlyArray<ChangeRequesterType> = [
  "BRAND",
  "CREATOR",
];

const getId = (item: ChangeRequestInfo) => item.requestId;
const isPending = (item: ChangeRequestInfo) => item.status === "PENDING";
const getSubmittedAt = (item: ChangeRequestInfo) => item.requestedAt;
const getProcessedAt = (item: ChangeRequestInfo) => item.processedAt;

function getProcessedText(item: ChangeRequestInfo) {
  // 요청한 쪽이 취소한 요청은 「전체」에만 있고 날짜 없이 회색으로만 적는다
  if (item.status === "CANCELED") {
    return "취소";
  }
  return `${formatMonthDay(item.processedAt)} ${item.status === "APPROVED" ? "승인" : "반려"}`;
}

/** 정보 변경 요청(시안 05) — 요청 목록 · 서류 · 바뀌는 값이 한 화면이다 */
export default function ChangeRequestReviewPage() {
  const navigation = useReviewNavigation(BASE_PATH);
  const { selectedId, requestedTab, keyword, searchParams, go } = navigation;
  const requesterType = REQUESTER_TYPES.find(
    (type) => type === searchParams.get(REQUESTER_PARAM)
  );
  const {
    data: detail,
    isError: isDetailError,
    refetch,
  } = useGetChangeRequestDetail(selectedId);

  const tab = resolveReviewTab(requestedTab, detail?.status);
  const fetchPage = useCallback(
    (params: {
      tab: ReviewTab;
      keyword: string;
      page: number;
      size: number;
    }) => {
      const { tab: status, ...rest } = params;
      return changeRequestService.getChangeRequestList({
        ...rest,
        status,
        requesterType,
      });
    },
    [requesterType]
  );
  const list = useReviewList({
    listKey: CHANGE_REQUEST_LIST_QUERY_KEY,
    tab,
    keyword,
    scope: requesterType,
    fetchPage,
    getId,
    isPending,
    getSubmittedAt,
    getProcessedAt,
  });
  const typeCounts = useGetRequesterTypeCounts(tab, keyword);
  const formatDue = useFormatDue();

  const toRow = (item: ChangeRequestInfo): ReviewListRow => {
    const pending = isPending(item);
    const requester = item.requester;
    return {
      id: item.requestId,
      name: requester.name,
      deadline: item.dueAt ? formatDue(item.dueAt) : null,
      processed: pending ? null : getProcessedText(item),
      meta: [
        CHANGE_REQUESTER_LABELS[requester.type],
        getTypeLabel(item.type, item.typeLabel),
        `${formatSubmittedDate(item.requestedAt, pending)} 요청`,
      ],
    };
  };

  // 이 탭에 요청이 하나도 없으면 나눠 볼 것도 없다(시안 E1 · E2)
  const hasRequests =
    !!requesterType || !typeCounts || typeCounts.BRAND + typeCounts.CREATOR > 0;
  const isFilteredEmpty =
    !!requesterType &&
    !keyword &&
    !list.isLoading &&
    !list.isError &&
    list.items.length === 0;

  return (
    <ReviewShell
      title="정보 변경 요청"
      searchLabel="브랜드명 · 쇼룸명"
      keyword={keyword}
      onSearch={(next) => go(null, { status: tab, keyword: next })}
      list={
        <ReviewListPane
          navigation={navigation}
          tab={tab}
          list={list}
          toRow={toRow}
          noun={NOUN}
          filter={
            hasRequests && (
              <RequesterFilter
                value={requesterType}
                counts={typeCounts}
                onChange={(next) =>
                  go(null, { status: tab, [REQUESTER_PARAM]: next ?? "" })
                }
              />
            )
          }
        />
      }
    >
      {selectedId === null ? (
        isFilteredEmpty ? (
          // 나눠 본 쪽만 비었다 — 「모두 처리했습니다」가 아니다
          <ReviewEmpty title={`선택한 ${NOUN}이 없습니다`} />
        ) : (
          <ReviewDetailEmpty
            tab={tab}
            keyword={keyword}
            list={list}
            noun={NOUN}
            searchHint="다른 이름으로 검색해 보세요."
          />
        )
      ) : detail ? (
        <ChangeRequestReview
          // 요청이 바뀌면 보던 서류 · 열린 창 · 적던 사유를 비운다
          key={detail.requestId}
          detail={detail}
          deadline={detail.dueAt ? formatDue(detail.dueAt) : null}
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

/** 시안 `.fl0` — 모두 · 브랜드 · 인플루언서. 탭을 바꿔도 고른 것이 남는다 */
function RequesterFilter(props: {
  value: ChangeRequesterType | undefined;
  counts: Record<ChangeRequesterType, number> | undefined;
  onChange: (value: ChangeRequesterType | undefined) => void;
}) {
  const { value, counts, onChange } = props;
  return (
    <div
      role="group"
      aria-label="요청한 쪽"
      className="flex h-[38px] shrink-0 items-center gap-3.5 border-b border-sz-n-200 px-5 text-[12px]"
    >
      {[undefined, ...REQUESTER_TYPES].map((type) => {
        const isOn = type === value;
        return (
          <button
            key={type ?? "ANY"}
            type="button"
            aria-pressed={isOn}
            onClick={() => onChange(type)}
            className={cn(
              "cursor-pointer rounded-[3px] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sz-accent-500",
              isOn
                ? "font-semibold text-sz-n-900"
                : "text-sz-n-600 underline-offset-[5px] hover:text-sz-n-900 hover:underline"
            )}
          >
            {type
              ? `${CHANGE_REQUESTER_LABELS[type]} ${counts?.[type] ?? ""}`
              : "모두"}
          </button>
        );
      })}
    </div>
  );
}
