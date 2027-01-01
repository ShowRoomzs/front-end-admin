import {
  PageTitleBar,
  PanelSearch,
} from "@/common/components/Panel/PageTitleBar";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import { PanelSide } from "@/common/components/Panel/PanelSide";
import { PanelToolbar } from "@/common/components/Panel/PanelToolbar";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import { FOCUS_RING, PANEL_BTN } from "@/common/components/Panel/panelStyle";
import { DialogSelect } from "@/common/components/Dialog/ActionDialog";
import { useListUrlState } from "@/common/hooks/useListUrlState";
import toast from "@/common/lib/toast";
import { getApiError } from "@/common/utils/apiError";
import { getNextTaskId } from "@/common/utils/nextTask";
import InquiryList from "@/features/inquiry/components/InquiryList";
import InquiryPane from "@/features/inquiry/components/InquiryPane";
import InquirySide from "@/features/inquiry/components/InquirySide";
import {
  INQUIRY_TABS,
  INQUIRY_URL_DEFAULTS,
  MIN_KEYWORD_LENGTH,
} from "@/features/inquiry/constants/params";
import {
  useInquiryDetail,
  useInquiryRows,
  useInquiryTypes,
  useToAnswerCount,
} from "@/features/inquiry/hooks/useInquiryQueries";
import type { InquiryStatusFilter } from "@/features/inquiry/types/inquiry";
import { useState } from "react";
import { Navigate, useParams } from "react-router-dom";

const EMPTY_TEXT: Record<InquiryStatusFilter, string> = {
  WAITING: "답변할 문의가 없습니다",
  ANSWERED: "답변한 문의가 없습니다",
  ALL: "문의가 없습니다",
};

/** 1:1 문의(시안 06) — 목록 · 문의와 답변 · 주문과 지난 문의를 한 화면에 */
export default function InquiryPage() {
  const { params, selectedParam, setParams, select } =
    useListUrlState(INQUIRY_URL_DEFAULTS);
  const { keyword, userId, type } = params;
  const isSearching = keyword !== "" || userId !== "";
  const status =
    INQUIRY_TABS.find((tab) => tab.value === params.status)?.value ??
    (isSearching ? "ALL" : "WAITING");
  const isTypeShown = !isSearching && status !== "WAITING";

  const list = useInquiryRows({
    status: status === "WAITING" && !isSearching ? "TO_ANSWER" : status,
    type: isTypeShown && type ? type : null,
    keyword,
    userId,
  });
  const { rows, counts } = list;
  const { data: toAnswerCount } = useToAnswerCount();
  const { data: types = [] } = useInquiryTypes();

  // 옛 화면을 보여 주는 동안에는 새 목록의 첫 줄을 아직 모른다
  const selectedId =
    selectedParam ?? (list.isLoading ? null : (rows[0]?.inquiryId ?? null));
  /** 오른쪽 「이 소비자의 문의」에서 연 지난 문의 — 왼쪽은 그대로 두고 가운데만 바뀐다 */
  const [view, setView] = useState<{ from: number; id: number } | null>(null);
  const shownId = view && view.from === selectedId ? view.id : selectedId;
  const detail = useInquiryDetail(shownId);
  const inquiry = detail.data;

  const handleSelect = (inquiryId: number) => {
    setView(null);
    select(inquiryId);
  };

  const goNext = (processedId: number) => {
    const waitingIds = rows
      .filter((row) => row.status === "WAITING")
      .map((row) => row.inquiryId);
    const next = getNextTaskId(waitingIds, processedId);
    setView(null);
    // 「답변할 문의」에서는 처리한 문의가 목록에서 빠진다. 다른 탭에서는 남은 일이 없으면 그대로 둔다
    if (next !== null || status === "WAITING") select(next);
  };

  /** 먼저 답변된 문의 — 「답변 완료」로 옮겨 그 답변을 보여 준다 */
  const handleAlreadyAnswered = (inquiryId: number) => {
    void list.refetch();
    if (isSearching || status !== "WAITING") return;
    setView(null);
    setParams({ status: "ANSWERED", type: "" }, inquiryId);
  };

  const handleGone = (inquiryId: number) => {
    goNext(inquiryId);
    void list.refetch();
  };

  const handleSearch = (next: string) => {
    if (next.length > 0 && next.length < MIN_KEYWORD_LENGTH) {
      toast.info(`${MIN_KEYWORD_LENGTH}글자부터 찾을 수 있습니다.`);
      return;
    }
    setView(null);
    setParams({ keyword: next, userId: "", status: "", type: "" });
  };

  const renderMain = () => {
    if (inquiry && inquiry.inquiryId === shownId) {
      return (
        <InquiryPane
          key={inquiry.inquiryId}
          inquiry={inquiry}
          onAnswered={goNext}
          onAlreadyAnswered={handleAlreadyAnswered}
          onGone={handleGone}
        />
      );
    }
    if (list.isError || detail.isError) {
      const isGone = getApiError(detail.error).status === 404;
      return (
        <PanelEmpty
          title={isGone ? "문의를 찾을 수 없습니다" : "불러오지 못했습니다"}
          action={
            !isGone && (
              <button
                type="button"
                className={PANEL_BTN}
                onClick={() => {
                  if (list.isError) void list.refetch();
                  if (detail.isError) void detail.refetch();
                }}
              >
                다시 시도
              </button>
            )
          }
        />
      );
    }
    if (shownId !== null || list.isLoading) {
      return <PanelEmpty>불러오는 중</PanelEmpty>;
    }
    return null;
  };

  const isEmpty = !list.isLoading && !list.isError && shownId === null;
  const emptyText = keyword
    ? `「${keyword}」에 맞는 문의가 없습니다`
    : EMPTY_TEXT[status];
  const setStatus = (next: InquiryStatusFilter) => {
    setView(null);
    setParams({ status: next === "WAITING" ? "" : next, type: "" });
  };

  return (
    <>
      <PageTitleBar title="1:1 문의">
        <PanelSearch
          key={keyword}
          keyword={keyword}
          placeholder="소비자 이름 · 휴대폰 · 문의번호 · 주문번호 · 문의 내용"
          ariaLabel="1:1 문의 검색"
          onSearch={handleSearch}
        />
      </PageTitleBar>
      <SplitPanel layout={isEmpty ? "list" : "three"}>
        <PanelMain>
          <div className="flex min-h-0 flex-1 flex-col bg-sz-n-50">
            {isSearching ? (
              <PanelToolbar
                tabs={[
                  {
                    value: "RESULT",
                    label: "검색 결과",
                    count:
                      status === "ALL"
                        ? counts?.all
                        : status === "WAITING"
                          ? counts?.waiting
                          : counts?.answered,
                  },
                ]}
                value="RESULT"
                onChange={() => undefined}
              >
                <button
                  type="button"
                  className={`h-7 cursor-pointer rounded-[6px] px-2 text-[13px] text-sz-n-600 hover:text-sz-n-900 ${FOCUS_RING}`}
                  onClick={() => handleSearch("")}
                >
                  지우기
                </button>
              </PanelToolbar>
            ) : (
              <PanelToolbar
                tabs={INQUIRY_TABS.map(({ value, label }) => ({
                  value,
                  label,
                  count:
                    value === "WAITING"
                      ? toAnswerCount
                      : counts?.[value === "ALL" ? "all" : "answered"],
                }))}
                value={status}
                onChange={setStatus}
              />
            )}
            {isTypeShown && (
              <div className="shrink-0 border-b border-sz-n-200 px-4 py-2">
                <DialogSelect
                  aria-label="유형"
                  value={type}
                  onChange={(event) => setParams({ type: event.target.value })}
                >
                  <option value="">유형 전체</option>
                  {types.map((option) => (
                    <option key={option.code} value={option.code}>
                      {option.label}
                    </option>
                  ))}
                </DialogSelect>
              </div>
            )}
            <InquiryList
              rows={list.isLoading ? [] : rows}
              selectedId={selectedId}
              onSelect={handleSelect}
              scrollKey={[status, type, keyword, userId].join("|")}
              emptyText={
                list.isLoading
                  ? "불러오는 중"
                  : list.isError
                    ? "불러오지 못했습니다"
                    : emptyText
              }
              hasMore={!list.isLoading && list.hasMore}
              isLoadingMore={list.isLoadingMore}
              onLoadMore={list.loadMore}
            />
          </div>
        </PanelMain>
        <PanelMain hasLeftLine>{renderMain()}</PanelMain>
        {!isEmpty &&
          (inquiry ? (
            <InquirySide
              inquiry={inquiry}
              onView={(id) =>
                selectedId !== null && setView({ from: selectedId, id })
              }
            />
          ) : (
            <PanelSide>{null}</PanelSide>
          ))}
      </SplitPanel>
    </>
  );
}

/** 옛 상세 주소(홈 · 주문 · 반품·교환의 링크) — 그 문의를 연 채로 보여 준다 */
export function InquiryLinkRedirect() {
  const { inquiryId } = useParams();
  return <Navigate to={`/support/inquiry?sel=${inquiryId}`} replace />;
}
