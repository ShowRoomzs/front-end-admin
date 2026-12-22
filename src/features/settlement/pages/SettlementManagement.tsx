import ListViewWrapper from "@/common/components/ListViewWrapper/ListViewWrapper";
import Pagination from "@/common/components/Pagination/Pagination";
import {
  policyDaysText,
  usePolicyValues,
} from "@/common/hooks/usePolicyValues";
import { usePaginationInfo } from "@/common/hooks/usePaginationInfo";
import { useParams } from "@/common/hooks/useParams";
import type { PageInfo } from "@/common/types/page";
import {
  SELECT_TOOLBAR_CLASS,
  TAB_CLASS,
  TAB_ON_CLASS,
} from "@/common/constants/dsStyle";
import { MODAL_SELECT_CHEVRON_STYLE } from "@/common/constants/selectStyle";
import Btn from "@/features/contract/components/shared/Btn";
import {
  ClawbackTable,
  EvidenceTable,
  SettlementTable,
} from "@/features/settlement/components/list/ListTables";
import { WithholdingReportModal } from "@/features/settlement/components/modals/SettlementModals";
import { TSub } from "@/features/settlement/components/shared/StlParts";
import {
  ALL_SORT_OPTIONS,
  EVIDENCE_SORT_OPTIONS,
  FIXED_SORT_LABEL,
  PAGE_SIZES,
  SETTLEMENT_INITIAL_PARAMS,
  SETTLEMENT_LIST_PATH,
  SETTLEMENT_NO_PREFIX,
  SETTLEMENT_ROW_TABS,
  SETTLEMENT_TABS,
  PAYEE_LABEL,
} from "@/features/settlement/constants/params";
import {
  useGetAdminClawbackList,
  useGetAdminEvidenceList,
  useGetAdminSettlementList,
  useGetAdminSettlementSummary,
} from "@/features/settlement/hooks/useAdminSettlement";
import type {
  EvidenceListItem,
  SettlementListItem,
  SettlementListParams,
  SettlementListResponse,
  SettlementPayee,
  SettlementSort,
  SettlementSummary,
  SettlementTab,
  SettlementToolbar,
} from "@/features/settlement/types";
import { md, won } from "@/features/settlement/utils/format";
import { normalizeListParams } from "@/features/settlement/utils/listParams";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";

/** 시안 `.inp` — 32px · 13px · 6px 10px */
const INPUT_CLASS =
  "h-8 w-[300px] rounded-[6px] border border-sz-n-300 bg-white px-2.5 py-1.5 text-[13px] text-sz-n-900 outline-none placeholder:text-sz-n-400 focus:border-sz-accent-500 focus:ring-[3px] focus:ring-sz-accent-50 disabled:cursor-not-allowed disabled:bg-sz-n-50";

/** 빈 상태 문구 — 확인 기간 영업일은 서버 정책값(`settlementReviewBusinessDays` · 없으면 「N영업일」) */
const emptyText = (
  reviewDays: string
): Record<SettlementTab, { title: string; desc: string }> => ({
  ALL: {
    title: "정산이 없습니다",
    desc: "정산은 공구의 주문이 모두 종결되면 생성됩니다.",
  },
  REVIEWING: {
    title: "정산 확인 중인 회차가 없습니다",
    desc: `주문이 모두 종결되면 금액이 공개되고 ${reviewDays} 확인 기간이 시작됩니다.`,
  },
  ADJUSTING: {
    title: "조정 협의 중인 회차가 없습니다",
    desc: "확인 기간에 정산 조정 요청이 들어오면 이 탭에 모입니다.",
  },
  PAYOUT_FAILED: {
    title: "분배 실패 건이 없습니다",
    desc: "PG 3자 분배에서 반환된 몫이 생기면 이 탭에 모입니다.",
  },
  EVIDENCE: {
    title: "처리할 증빙이 없습니다",
    desc: "세금계산서 확인 · 브랜드 세금계산서 발행 건이 이 탭에 모입니다.",
  },
  CLAWBACK: {
    title: "차감 건이 없습니다",
    desc: "정산이 끝난 뒤 환불된 건이 생기면 이 탭에 모입니다.",
  },
});

const b = (value: ReactNode, className?: string) => (
  <b className={cn("font-semibold text-sz-n-900", className)}>{value}</b>
);

/**
 * 실패 수취자가 한 종류뿐이면 그 이름 — 서버 구조값 `failedPayeeCounts`(C11 · 5d6789ec)로 가른다.
 * 한 종류면 시안 L4처럼 「인플루언서 몫만 반환」, 여럿이면 서버 문구 `failedPayeeLabel`(「인플루언서 2 · 브랜드 1」).
 */
function singleFailedPayee(
  toolbar: SettlementToolbar | null | undefined
): string | null {
  const payees = Object.entries(toolbar?.failedPayeeCounts ?? {})
    .filter(([, count]) => (count ?? 0) > 0)
    .map(([payee]) => payee as SettlementPayee);
  return payees.length === 1 ? PAYEE_LABEL[payees[0]] : null;
}

/** 증빙 운영자 조치 나눔 「(대조 1 · 발행 3)」(시안 07a L5 · 어-24) — 서버가 나눠 주지 않으면(옛 응답) 비운다 */
function evidenceActionSplit(
  toolbar: SettlementToolbar | null | undefined
): string | null {
  const verify = toolbar?.verifyPendingCount;
  const issue = toolbar?.issuePendingCount;
  if (verify === undefined || issue === undefined) return null;
  return `(확인 ${verify} · 발행 ${issue}) `;
}

/** 툴바 요약 한 줄 — 서버 toolbar · 탭 숫자로 그린다(07a) */
function toolbarLine(input: {
  tab: SettlementTab;
  total: number | undefined;
  toolbar: SettlementToolbar | null | undefined;
  summary: SettlementSummary | undefined;
  hasKeyword: boolean;
  /** 브랜드 상세에서 `?marketId=`로 들어왔을 때 그 브랜드명(행에서 읽는다) */
  brandFilterName: string | null;
  /** 인플루언서 상세에서 `?creatorId=`로 들어왔을 때 그 쇼룸명(행에서 읽는다) */
  creatorFilterName: string | null;
}): ReactNode {
  const {
    tab,
    total,
    toolbar,
    summary,
    hasKeyword,
    brandFilterName,
    creatorFilterName,
  } = input;
  if (total === undefined) return null;
  switch (tab) {
    case "EVIDENCE":
      return (
        <>
          증빙 처리 {b(toolbar?.count ?? total)}건 · 운영자 조치{" "}
          {b(toolbar?.operatorActionCount ?? 0)}건{" "}
          <TSub>
            {evidenceActionSplit(toolbar)}· 지급 보류{" "}
            {toolbar?.payoutBlockedCount ?? 0}건
          </TSub>
        </>
      );
    case "CLAWBACK": {
      const unrecoverable = toolbar?.unrecoverableCount ?? 0;
      return (
        <>
          차감 {b(toolbar?.count ?? total)}건 · 미회수 {b(unrecoverable)}건{" "}
          {unrecoverable > 0 && (
            <>{b(won(toolbar?.unrecoverableAmount ?? 0), "tabular-nums")}원</>
          )}
        </>
      );
    }
    case "REVIEWING":
      return (
        <>
          정산 확인 중 {b(total)}건{" "}
          <TSub>· 마감까지 조정 요청이 없으면 자동 확정</TSub>
        </>
      );
    case "ADJUSTING":
      return (
        <>
          조정 협의 {b(total)}건
          {total > 0 && (
            <>
              {" "}
              · 보류 {b(won(toolbar?.heldAmount ?? 0), "tabular-nums")}원 기준
              전액{" "}
              {toolbar?.earliestDeadlineAt && (
                <TSub>· 최단 합의 기한 {md(toolbar.earliestDeadlineAt)}</TSub>
              )}
            </>
          )}
        </>
      );
    case "PAYOUT_FAILED": {
      const days = toolbar?.elapsedDays;
      const onlyPayee = singleFailedPayee(toolbar);
      return (
        <>
          분배 실패 {b(total)}건
          {total > 0 && (
            <>
              {" "}
              · 미전달 {b(won(toolbar?.undeliveredAmount ?? 0), "tabular-nums")}
              원{" "}
              <TSub>
                {onlyPayee
                  ? `· ${onlyPayee} 몫만 반환 `
                  : toolbar?.failedPayeeLabel &&
                    `· 실패 수취자 ${toolbar.failedPayeeLabel} `}
                {days !== undefined &&
                  (total > 1 ? `· 최장 ${days}일 경과` : `· ${days}일 경과`)}
              </TSub>
            </>
          )}
        </>
      );
    }
    default: {
      // 탭 숫자는 검색 · 브랜드 · 인플루언서 필터와 무관한 전체 기준이라 걸러 볼 때는 총 건수만 보인다
      const filtered =
        hasKeyword || brandFilterName !== null || creatorFilterName !== null;
      const adjusting = filtered ? 0 : (summary?.tabCounts.ADJUSTING ?? 0);
      const failed = filtered ? 0 : (summary?.tabCounts.PAYOUT_FAILED ?? 0);
      return (
        <>
          총 {b(total)}건{adjusting > 0 && <> · 조정 협의 {b(adjusting)}건</>}
          {failed > 0 && <> · 분배 실패 {b(failed)}건</>}
          {brandFilterName && <TSub> · 브랜드 {brandFilterName}</TSub>}
          {creatorFilterName && <TSub> · 인플루언서 {creatorFilterName}</TSub>}
        </>
      );
    }
  }
}

/**
 * L1~L7 — 어드민 공구 정산 목록(ui-admin-07a rev.2 · `GET /v1/admin/settlements`).
 *
 * 조회 화면이다 — 관리 열 · 체크박스 · 일괄 액션 · 확정 버튼이 없고 행 클릭으로 상세(07b)에 간다.
 * 필터는 탭 + 검색 한 칸 + 초기화 한 줄이고 기간 필터를 두지 않는다(공구당 정산 1건이라 회차가 드물다).
 */
/** 「현금영수증 미제출」 보기에서 한 번에 받는 증빙 수 — Spring 기본 최대 페이지 크기 */
const EVIDENCE_ALL_SIZE = 2000;

/** 인플루언서 현금영수증 중 아직 제출하지 않은 것(PENDING_INPUT)만 — 한 페이지로 돌려준다 */
function onlyCashReceiptMissing(
  data: SettlementListResponse<EvidenceListItem> | undefined
): SettlementListResponse<EvidenceListItem> | undefined {
  if (!data) return undefined;
  const content = data.content.filter(
    (row) =>
      row.type === "CREATOR_CASH_RECEIPT" && row.status === "PENDING_INPUT"
  );
  return {
    ...data,
    content,
    pageInfo: {
      ...data.pageInfo,
      currentPage: 1,
      totalPages: 1,
      totalResults: content.length,
      hasNext: false,
    },
  };
}

export default function SettlementManagement() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    params: rawParams,
    localParams,
    update,
    updateParam,
    updateParams,
    updateLocalParam,
  } = useParams<SettlementListParams>(SETTLEMENT_INITIAL_PARAMS);
  // 주소에서 읽은 값(문자열 · 예전 탭 이름)을 서버가 받는 값으로 고른다
  const params = useMemo(() => normalizeListParams(rawParams), [rawParams]);
  const [reportOpen, setReportOpen] = useState(false);
  const { data: policy } = usePolicyValues();
  const EMPTY_TEXT = emptyText(
    policyDaysText(policy, "settlementReviewBusinessDays")
  );

  const tab = params.tab;
  const isSettlementRowTab = SETTLEMENT_ROW_TABS.includes(tab);
  const { data: summary } = useGetAdminSettlementSummary();
  const settlementQuery = useGetAdminSettlementList(params, isSettlementRowTab);
  /*
    「현금영수증 미제출」 보기(12.22 대표 결정 S-4) — 서버 증빙 탭은 끝나지 않은 문서를 모두 내리고 유형 · 상태로
    거르지 않는다(AdminEvidenceRows). 페이지 단위로 거르면 다른 페이지의 미제출 건이 빠지므로, 켜면 전체를 한 번에
    받아(Spring 최대 2000건) 인플루언서 현금영수증 · 제출 대기만 남긴다.
  */
  const [cashMissingOnly, setCashMissingOnly] = useState(false);
  const isEvidenceTab = tab === "EVIDENCE";
  const evidenceQuery = useGetAdminEvidenceList(
    params,
    isEvidenceTab && !cashMissingOnly
  );
  const allEvidenceQuery = useGetAdminEvidenceList(
    { ...params, page: 1, size: EVIDENCE_ALL_SIZE },
    isEvidenceTab && cashMissingOnly
  );
  const cashMissingData = useMemo(
    () => onlyCashReceiptMissing(allEvidenceQuery.data),
    [allEvidenceQuery.data]
  );
  const clawbackQuery = useGetAdminClawbackList(params, tab === "CLAWBACK");

  const active: {
    data: SettlementListResponse<unknown> | undefined;
    isLoading: boolean;
    isError: boolean;
  } =
    tab === "EVIDENCE"
      ? cashMissingOnly
        ? { ...allEvidenceQuery, data: cashMissingData }
        : evidenceQuery
      : tab === "CLAWBACK"
        ? clawbackQuery
        : settlementQuery;
  const pageData: PageInfo | undefined = active.data?.pageInfo;
  const rowCount = active.data?.content.length ?? 0;
  const pageInfo = usePaginationInfo({
    data: pageData,
    onPageChange: (page) => updateParam("page", page),
  });

  const goDetail = useCallback(
    (settlementId: number) => {
      // 목록 조건을 들고 간다 — 상세가 이 순서로 이전/다음을 계산하고 [목록]은 같은 자리로 돌아온다
      navigate({
        pathname: `${SETTLEMENT_LIST_PATH}/${settlementId}`,
        search: location.search,
      });
    },
    [navigate, location.search]
  );

  const changeTab = (value: SettlementTab) => {
    setCashMissingOnly(false);
    updateParams({
      tab: value,
      sort: value === "ALL" ? "SCHEDULE_DESC" : "",
      page: 1,
    });
  };

  const resetAll = () => updateParams(SETTLEMENT_INITIAL_PARAMS);

  // 증빙 탭은 서버가 검색어를 받지 않는다 — 입력을 막고 검색 결과 없음 문구도 쓰지 않는다
  const searchable = tab !== "EVIDENCE";
  const keyword = searchable ? params.keyword.trim() : "";
  const showPager =
    rowCount > 0 && (tab === "ALL" || (pageData?.totalPages ?? 0) > 1);
  const showSizeSelect = isSettlementRowTab;

  return (
    <ListViewWrapper>
      {/* 시안 `.filter` — 탭 · 검색 · 초기화 한 줄 */}
      <div className="mb-4 flex items-center justify-between gap-4 rounded-[8px] border border-sz-n-200 bg-white px-4 py-3 leading-[1.6]">
        <div className="flex">
          {SETTLEMENT_TABS.map((item) => {
            const isActive = item.value === tab;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => changeTab(item.value)}
                aria-pressed={isActive}
                className={cn(
                  TAB_CLASS,
                  "flex items-center gap-1.5",
                  isActive && TAB_ON_CLASS
                )}
              >
                {item.label}
                <span
                  className={cn(
                    "rounded-[8px] px-[5px] text-[10px]",
                    isActive
                      ? "bg-sz-accent-50 text-sz-accent-600"
                      : "bg-sz-n-100 text-sz-n-600"
                  )}
                >
                  {summary?.tabCounts[item.value] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex gap-1.5">
          <input
            className={INPUT_CLASS}
            aria-label="정산 검색"
            placeholder={
              searchable
                ? tab === "CLAWBACK"
                  ? "차감번호 · 정산번호 · 주문번호 · 브랜드명 · 쇼룸명 입력"
                  : "공구명 · 브랜드명 · 쇼룸명 · 정산번호 입력"
                : "증빙 처리 탭은 검색 없이 기한 순으로 봅니다"
            }
            disabled={!searchable}
            value={searchable ? localParams.keyword : ""}
            onChange={(event) =>
              updateLocalParam("keyword", event.target.value)
            }
            onKeyDown={(event) => {
              if (event.key === "Enter") update();
            }}
          />
          <Btn variant="secondary" onClick={update} disabled={!searchable}>
            검색
          </Btn>
          <Btn variant="secondary" onClick={resetAll}>
            초기화
          </Btn>
        </div>
      </div>

      <div className="flex flex-col overflow-hidden rounded-[8px] border border-sz-n-200 bg-white leading-[1.6] text-sz-n-900">
        <div className="flex shrink-0 items-center justify-between border-b border-sz-n-200 px-4 py-2.5">
          <span className="text-[12px] text-sz-n-600">
            {toolbarLine({
              tab,
              total: pageData?.totalResults,
              toolbar: active.data?.toolbar,
              summary,
              hasKeyword: keyword !== "",
              // 정산 탭만 브랜드 · 인플루언서로 걸러진다(증빙 · 차감 탭은 서버가 전체를 준다)
              brandFilterName:
                isSettlementRowTab && params.marketId
                  ? (settlementQuery.data?.content[0]?.brandName ?? null)
                  : null,
              creatorFilterName:
                isSettlementRowTab && params.creatorId
                  ? (settlementQuery.data?.content[0]?.showroomName ?? null)
                  : null,
            })}
          </span>
          <div className="flex items-center gap-2">
            {isEvidenceTab && (
              <button
                type="button"
                aria-pressed={cashMissingOnly}
                className={cn(
                  "inline-flex h-8 items-center rounded-full border px-3 text-[12px] transition-colors",
                  cashMissingOnly
                    ? "border-sz-accent-500 bg-sz-accent-50 font-medium text-sz-accent-600"
                    : "border-sz-n-300 bg-white text-sz-n-700 hover:bg-sz-n-100"
                )}
                onClick={() => {
                  setCashMissingOnly((prev) => !prev);
                  updateParam("page", 1);
                }}
              >
                현금영수증 미제출
                {cashMissingOnly && cashMissingData && (
                  <span className="ml-1 tabular-nums">
                    {cashMissingData.content.length}
                  </span>
                )}
              </button>
            )}
            {tab === "ALL" && rowCount > 0 && (
              <Btn variant="secondary" onClick={() => setReportOpen(true)}>
                원천세 신고 자료
              </Btn>
            )}
            <select
              aria-label="정렬"
              className={SELECT_TOOLBAR_CLASS}
              style={MODAL_SELECT_CHEVRON_STYLE}
              value={params.sort}
              onChange={(event) =>
                updateParams({
                  sort: event.target.value as SettlementSort,
                  page: 1,
                })
              }
            >
              {tab === "ALL" ? (
                ALL_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))
              ) : tab === "EVIDENCE" ? (
                EVIDENCE_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))
              ) : (
                <option value="">{FIXED_SORT_LABEL[tab]}</option>
              )}
            </select>
            {showSizeSelect && (
              <select
                aria-label="표시 건수"
                className={SELECT_TOOLBAR_CLASS}
                style={MODAL_SELECT_CHEVRON_STYLE}
                value={params.size}
                onChange={(event) =>
                  updateParams({ size: Number(event.target.value), page: 1 })
                }
              >
                {PAGE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}건씩
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {tab === "EVIDENCE" ? (
          <EvidenceTable
            rows={
              (cashMissingOnly ? cashMissingData : evidenceQuery.data)
                ?.content ?? []
            }
            onRowClick={(row) => goDetail(row.settlementId)}
          />
        ) : tab === "CLAWBACK" ? (
          <ClawbackTable
            rows={clawbackQuery.data?.content ?? []}
            onRowClick={(row) => goDetail(row.originSettlementId)}
          />
        ) : (
          <SettlementTable
            rows={settlementQuery.data?.content ?? []}
            footer={settlementQuery.data?.footer ?? null}
            onRowClick={(row: SettlementListItem) => goDetail(row.settlementId)}
          />
        )}

        {rowCount === 0 &&
          (active.isLoading ? (
            <div className="flex justify-center py-12 text-sz-n-400">
              <Loader2 className="size-5 animate-spin" aria-hidden />
            </div>
          ) : active.isError ? (
            <div className="py-[18px] text-center">
              <div className="text-[13px] font-medium text-sz-n-700">
                정산 목록을 불러오지 못했습니다
              </div>
              <div className="mt-[5px] text-[12px] text-sz-n-500">
                잠시 후 다시 시도해 주세요.
              </div>
            </div>
          ) : keyword ? (
            // L7 — 기간 필터가 없어 결과가 없으면 정말 없는 것이다 · 검색어는 지우지 않는다
            <div className="py-[18px] text-center">
              <div className="mb-2.5 text-[28px] text-sz-n-300">◎</div>
              <div className="text-[13px] font-medium text-sz-n-700">
                <span
                  className={cn(
                    keyword.toUpperCase().startsWith(SETTLEMENT_NO_PREFIX) &&
                      "tabular-nums"
                  )}
                >
                  {keyword}
                </span>{" "}
                {tab === "CLAWBACK" ? "차감 건이 없습니다" : "정산이 없습니다"}
              </div>
              <div className="mt-[5px] text-[12px] text-sz-n-500">
                {tab === "CLAWBACK"
                  ? "차감번호 · 원 정산번호 · 주문번호 · 브랜드명 · 쇼룸명 중 하나로 검색됩니다."
                  : "정산번호 · 공구명 · 브랜드명 · 쇼룸명 중 하나로 검색됩니다."}{" "}
                철자를 확인해 주세요.
              </div>
              <div className="mt-4">
                <Btn
                  variant="secondary"
                  onClick={() => updateParams({ keyword: "", page: 1 })}
                >
                  검색 초기화
                </Btn>
              </div>
            </div>
          ) : isEvidenceTab && cashMissingOnly ? (
            <div className="py-[18px] text-center">
              <div className="text-[13px] font-medium text-sz-n-700">
                제출 대기 중인 현금영수증이 없습니다
              </div>
              <div className="mt-[5px] text-[12px] text-sz-n-500">
                간이과세자(세금계산서 발급 불가) 인플루언서가 지급 뒤
                현금영수증을 올리면 브랜드가 확인합니다.
              </div>
            </div>
          ) : (
            <div className="py-[18px] text-center">
              <div className="text-[13px] font-medium text-sz-n-700">
                {EMPTY_TEXT[tab].title}
              </div>
              <div className="mt-[5px] text-[12px] text-sz-n-500">
                {EMPTY_TEXT[tab].desc}
              </div>
            </div>
          ))}

        {showPager && (
          <div className="flex justify-center border-t border-sz-n-100 py-[11px]">
            <Pagination {...pageInfo} />
          </div>
        )}
      </div>

      {reportOpen && (
        <WithholdingReportModal onClose={() => setReportOpen(false)} />
      )}
    </ListViewWrapper>
  );
}
