import { DueLabel } from "@/common/components/Panel/DueText";
import { useFormatDue } from "@/common/hooks/useDue";
import {
  PageTitleBar,
  PanelSearch,
} from "@/common/components/Panel/PageTitleBar";
import { PanelSide } from "@/common/components/Panel/PanelSide";
import {
  PanelEmpty,
  PanelTable,
  type PanelColumn,
} from "@/common/components/Panel/PanelTable";
import {
  PanelSelect,
  PanelToolbar,
} from "@/common/components/Panel/PanelToolbar";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import { FOCUS_RING, PANEL_BTN } from "@/common/components/Panel/panelStyle";
import { useListUrlState } from "@/common/hooks/useListUrlState";
import { getApiError } from "@/common/utils/apiError";
import { formatEventTime } from "@/common/utils/dueText";
import { getNextTaskId } from "@/common/utils/nextTask";
import ProductInquirySide from "@/features/productInquiry/components/ProductInquirySide";
import {
  ANSWER_FILTERS,
  PRODUCT_INQUIRY_URL_DEFAULTS,
  type ProductInquiryTab,
} from "@/features/productInquiry/constants/params";
import {
  useProductInquiryDetail,
  useProductInquiryRows,
  useProductInquiryTypes,
} from "@/features/productInquiry/hooks/useProductInquiryQueries";
import type { ProductInquiryListItem } from "@/features/productInquiry/types/productInquiry";
import { Navigate, useParams } from "react-router-dom";

const EMPTY_TEXT: Record<ProductInquiryTab, string> = {
  "": "문의가 없습니다",
  DELETE_REQUESTED: "처리할 삭제 요청이 없습니다",
  DELETED: "삭제된 문의가 없습니다",
};

const text = "text-[13px] text-sz-n-700";

const COLUMNS: Array<PanelColumn<ProductInquiryListItem>> = [
  {
    key: "content",
    header: "질문",
    render: (row) => (
      <span title={row.content} className="text-[14px]">
        {row.content}
      </span>
    ),
  },
  {
    key: "product",
    header: "상품",
    width: 126,
    narrowWidth: 94,
    render: (row) => (
      <span title={row.productName} className={text}>
        {row.productName}
      </span>
    ),
  },
  {
    key: "brand",
    header: "브랜드",
    width: 116,
    narrowWidth: 90,
    render: (row) => (
      <span title={row.brandName} className={text}>
        {row.brandName}
      </span>
    ),
  },
  {
    key: "createdAt",
    header: "등록일",
    width: 64,
    render: (row) => (
      <span className={text}>
        {formatEventTime(row.createdAt).slice(0, -6)}
      </span>
    ),
  },
  {
    key: "status",
    header: "상태",
    width: 168,
    render: (row) => (
      <span className={text}>
        <RowStatus row={row} />
      </span>
    ),
  },
];

/** 「삭제 요청」 탭 — 처리한 요청은 결과와 처리한 날을 적는다 */
const REQUEST_COLUMNS = COLUMNS.map((column) =>
  column.key === "status"
    ? {
        ...column,
        render: (row: ProductInquiryListItem) => (
          <span className={text}>
            {row.deleteProcessedAt ? (
              `${row.deleteRequestResult === "REJECTED" ? "반려" : "삭제"} · ${formatEventTime(row.deleteProcessedAt).slice(0, -6)}`
            ) : (
              <RowStatus row={row} />
            )}
          </span>
        ),
      }
    : column
);

function RowStatus({ row }: { row: ProductInquiryListItem }) {
  const formatDue = useFormatDue();
  if (row.exposureStatus === "DELETED") return "삭제됨";
  const isRequest = row.exposureStatus === "DELETE_REQUESTED";
  if (!isRequest && row.status === "ANSWERED") return "답변 완료";
  const label = isRequest ? "삭제 요청" : "답변 대기";
  const dueAt = isRequest ? row.dueAt : row.answerDueAt;
  if (!dueAt) return label;
  const due = formatDue(dueAt, isRequest ? "day" : "business");
  // 삭제 요청은 운영자의 일이라 늘 노랑, 답변은 브랜드의 일이라 늦었을 때만 색을 넣는다
  const notOverTone = isRequest ? "near" : "normal";
  const tone = due.tone === "over" ? "over" : notOverTone;
  return <DueLabel due={{ ...due, tone, text: `${label} · ${due.text}` }} />;
}

/** 상품 문의(시안 07) — 목록과 질문 · 답변을 한 화면에. 운영자는 답하지 않고 지우기만 한다 */
export default function ProductInquiryPage() {
  const { params, selectedParam, setParams, select } = useListUrlState(
    PRODUCT_INQUIRY_URL_DEFAULTS
  );
  const { keyword, userId, marketId, type } = params;
  const isSearching = keyword !== "" || userId !== "" || marketId !== "";
  const tab: ProductInquiryTab =
    params.status === "DELETE_REQUESTED" || params.status === "DELETED"
      ? params.status
      : "";
  const answerFilter =
    ANSWER_FILTERS.find((option) => option.value === params.status)?.value ??
    "";
  const isFilterShown = !isSearching && tab === "";

  const list = useProductInquiryRows({
    view:
      tab === "DELETE_REQUESTED" && !isSearching
        ? "DELETE_REQUEST_ALL"
        : tab || answerFilter || "ALL",
    type: isFilterShown && type ? type : null,
    keyword,
    userId,
    marketId,
  });
  const { rows, counts, pendingIds } = list;
  const { data: types = [] } = useProductInquiryTypes();

  const selectedId =
    selectedParam ?? (list.isLoading ? null : (rows[0]?.inquiryId ?? null));
  const detail = useProductInquiryDetail(selectedId);
  const inquiry = detail.data;

  /** 남은 삭제 요청을, 없으면 바로 아래 문의를 연다 */
  const goNext = (processedId: number) => {
    const next = getNextTaskId(pendingIds, processedId);
    if (next !== null) {
      select(next);
      return;
    }
    const index = rows.findIndex((row) => row.inquiryId === processedId);
    select((rows[index + 1] ?? rows[index - 1])?.inquiryId ?? null);
  };

  const handleSearch = (next: string) =>
    setParams({
      keyword: next,
      userId: "",
      marketId: "",
      status: "",
      type: "",
    });

  const placeholder = list.isLoading ? (
    <PanelEmpty>불러오는 중</PanelEmpty>
  ) : list.isError ? (
    <PanelEmpty
      title="불러오지 못했습니다"
      action={
        <button type="button" className={PANEL_BTN} onClick={list.refetch}>
          다시 시도
        </button>
      }
    />
  ) : (
    <PanelEmpty>
      {keyword
        ? `「${keyword}」에 맞는 문의가 없습니다`
        : answerFilter || type
          ? "조건에 맞는 문의가 없습니다"
          : EMPTY_TEXT[tab]}
    </PanelEmpty>
  );

  return (
    <>
      <PageTitleBar title="상품 문의">
        <PanelSearch
          key={keyword}
          keyword={keyword}
          placeholder="상품 · 브랜드 · 소비자 이름 · 질문"
          ariaLabel="상품 문의 검색"
          onSearch={handleSearch}
        />
      </PageTitleBar>
      <SplitPanel layout="side">
        <PanelMain>
          {isSearching ? (
            <PanelToolbar
              tabs={[
                {
                  value: "RESULT",
                  label: "검색 결과",
                  count: tab || answerFilter ? rows.length : counts?.all,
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
            <PanelToolbar<ProductInquiryTab>
              tabs={[
                { value: "", label: "전체", count: counts?.all },
                {
                  value: "DELETE_REQUESTED",
                  label: "삭제 요청",
                  count: counts?.deleteRequestAll,
                },
                { value: "DELETED", label: "삭제됨", count: counts?.deleted },
              ]}
              value={tab}
              onChange={(status) => setParams({ status, type: "" })}
            >
              {isFilterShown && (
                <>
                  <PanelSelect
                    ariaLabel="상태"
                    value={answerFilter}
                    options={ANSWER_FILTERS}
                    onChange={(status) => setParams({ status })}
                  />
                  <PanelSelect
                    ariaLabel="유형"
                    value={type}
                    options={[
                      { value: "", label: "유형 전체" },
                      ...types.map((option) => ({
                        value: option.code,
                        label: option.label,
                      })),
                    ]}
                    onChange={(next) => setParams({ type: next })}
                  />
                </>
              )}
            </PanelToolbar>
          )}
          <PanelTable
            columns={
              tab === "DELETE_REQUESTED" && !isSearching
                ? REQUEST_COLUMNS
                : COLUMNS
            }
            rows={list.isLoading ? [] : rows}
            rowKey={(row) => row.inquiryId}
            selectedKey={selectedId}
            onSelect={select}
            placeholder={placeholder}
            scrollKey={[params.status, type, keyword, userId, marketId].join(
              "|"
            )}
            hasMore={!list.isLoading && list.hasMore}
            isLoadingMore={list.isLoadingMore}
            onLoadMore={list.loadMore}
          />
        </PanelMain>
        <PanelSide>
          {inquiry && inquiry.inquiryId === selectedId ? (
            <ProductInquirySide
              key={inquiry.inquiryId}
              inquiry={inquiry}
              onDone={goNext}
            />
          ) : detail.isError ? (
            <PanelEmpty>
              {getApiError(detail.error).status === 404
                ? "소비자가 이미 지운 문의입니다"
                : "불러오지 못했습니다"}
            </PanelEmpty>
          ) : (
            selectedId !== null && <PanelEmpty>불러오는 중</PanelEmpty>
          )}
        </PanelSide>
      </SplitPanel>
    </>
  );
}

/** 옛 상세 주소 — 그 문의를 연 채로 보여 준다 */
export function ProductInquiryLinkRedirect() {
  const { inquiryId } = useParams();
  return <Navigate to={`/support/product-inquiry?sel=${inquiryId}`} replace />;
}
