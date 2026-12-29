import {
  PageTitleBar,
  PanelSearch,
} from "@/common/components/Panel/PageTitleBar";
import { PanelSide } from "@/common/components/Panel/PanelSide";
import {
  PanelEmpty,
  PanelPager,
  PanelTable,
  type PanelColumn,
} from "@/common/components/Panel/PanelTable";
import {
  PanelSelect,
  PanelSizeSelect,
  PanelToolbar,
  type PanelSelectOption,
  type PanelTab,
} from "@/common/components/Panel/PanelToolbar";
import { PANEL_BTN } from "@/common/components/Panel/panelStyle";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import { withParticle } from "@/common/utils/particle";
import { useEffect } from "react";
import type { ReactNode } from "react";

interface ListParams<T extends string, S extends string> {
  tab: T;
  sort: S;
  keyword: string;
  page: number;
  size: number;
}

interface MemberListLayoutProps<R, T extends string, S extends string> {
  /** 「브랜드」 · 「인플루언서」 · 「소비자」 — 모두 받침이 없어 조사는 「가 · 를」 */
  title: string;
  searchPlaceholder: string;
  /** 검색 결과가 없을 때 아래 줄 */
  searchHint: string;
  params: ListParams<T, S>;
  onChangeParams: (patch: Partial<ListParams<T, S>>) => void;
  tabs: Array<PanelTab<T>>;
  sortOptions: Array<PanelSelectOption<S>>;
  columns: Array<PanelColumn<R>>;
  rows: Array<R>;
  rowKey: (row: R) => number;
  selectedKey: number | null;
  onSelect: (id: number) => void;
  /** 목록 조회 결과 */
  query: {
    isSuccess: boolean;
    isError: boolean;
    isPlaceholderData: boolean;
    refetch: () => unknown;
  };
  totalPages: number;
  /** 오른쪽 요약(420px) */
  children: ReactNode;
}

/** 회원 목록 세 화면의 틀(시안 12 · 14 · 16) — 왼쪽 표에서 고르면 오른쪽 요약이 바뀐다 */
export function MemberListLayout<R, T extends string, S extends string>(
  props: MemberListLayoutProps<R, T, S>
) {
  const {
    title,
    searchPlaceholder,
    searchHint,
    params,
    onChangeParams,
    tabs,
    sortOptions,
    columns,
    rows,
    rowKey,
    selectedKey,
    onSelect,
    query,
    totalPages,
    children,
  } = props;
  const { tab, sort, keyword, page, size } = params;
  const lastPage = Math.max(1, totalPages);
  // 보여 줄 줄이 없으면 정렬 · 개수 · 쪽도 없다
  const isBlank = query.isError || (query.isSuccess && rows.length === 0);

  // 처리하고 나서 마지막 쪽이 비면 남은 마지막 쪽으로 옮긴다
  const isPastEnd =
    query.isSuccess && !query.isPlaceholderData && page > lastPage;
  useEffect(() => {
    if (isPastEnd) onChangeParams({ page: lastPage } as typeof params);
  }, [isPastEnd, lastPage, onChangeParams]);

  let placeholder = <PanelEmpty>불러오는 중…</PanelEmpty>;
  if (query.isError) {
    placeholder = (
      <PanelEmpty
        title="목록을 불러오지 못했습니다"
        action={
          <button
            type="button"
            className={PANEL_BTN}
            onClick={() => query.refetch()}
          >
            다시 불러오기
          </button>
        }
      >
        잠시 뒤 다시 시도해 주세요
      </PanelEmpty>
    );
  } else if (query.isSuccess && keyword) {
    placeholder = (
      <PanelEmpty
        title={`「${keyword}」${withParticle(keyword)} 맞는 ${title}가 없습니다`}
        action={
          <button
            type="button"
            className={PANEL_BTN}
            onClick={() => onChangeParams({ keyword: "" } as typeof params)}
          >
            검색 지우기
          </button>
        }
      >
        {searchHint}
      </PanelEmpty>
    );
  } else if (query.isSuccess && tab === "WITHDRAWAL_PENDING") {
    placeholder = (
      <PanelEmpty title="처리할 탈퇴 신청이 없습니다">
        새 신청이 오면 홈과 왼쪽 메뉴에 숫자로 나옵니다
      </PanelEmpty>
    );
  } else if (query.isSuccess) {
    placeholder = <PanelEmpty title={`${title}가 없습니다`} />;
  }

  return (
    <>
      <PageTitleBar title={title}>
        <PanelSearch
          key={keyword}
          keyword={keyword}
          ariaLabel={`${title} 검색`}
          placeholder={searchPlaceholder}
          onSearch={(value) =>
            onChangeParams({ keyword: value, tab: "ALL" } as typeof params)
          }
        />
      </PageTitleBar>
      <SplitPanel layout="side">
        <PanelMain>
          <PanelToolbar
            tabs={tabs}
            value={tab}
            onChange={(value) =>
              onChangeParams({ tab: value } as typeof params)
            }
          >
            {!isBlank && (
              <>
                <PanelSelect
                  ariaLabel="정렬"
                  value={sort}
                  options={sortOptions}
                  onChange={(value) =>
                    onChangeParams({ sort: value } as typeof params)
                  }
                />
                <PanelSizeSelect
                  value={size}
                  onChange={(value) =>
                    onChangeParams({ size: value } as typeof params)
                  }
                />
              </>
            )}
          </PanelToolbar>
          <PanelTable
            columns={columns}
            rows={query.isError ? [] : rows}
            rowKey={rowKey}
            selectedKey={selectedKey}
            onSelect={onSelect}
            placeholder={placeholder}
            scrollKey={[tab, sort, keyword, page, size].join("|")}
          />
          {!isBlank && (
            <PanelPager
              page={page}
              totalPages={totalPages}
              onChange={(next) =>
                onChangeParams({ page: next } as typeof params)
              }
            />
          )}
        </PanelMain>
        {children}
      </SplitPanel>
    </>
  );
}

/** 요약을 그릴 회원이 아직 없을 때의 오른쪽 칸 */
export function MemberSummaryEmpty(props: {
  /** 「브랜드」 */
  noun: string;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}) {
  const { noun, isLoading, isError, onRetry } = props;

  return (
    <PanelSide>
      {isLoading ? (
        <PanelEmpty>불러오는 중…</PanelEmpty>
      ) : isError ? (
        <PanelEmpty
          title={`${noun} 정보를 불러오지 못했습니다`}
          action={
            <button type="button" className={PANEL_BTN} onClick={onRetry}>
              다시 불러오기
            </button>
          }
        >
          잠시 뒤 다시 시도해 주세요
        </PanelEmpty>
      ) : (
        <PanelEmpty>
          왼쪽에서 {noun}를 고르면
          <br />
          여기에 요약이 나옵니다
        </PanelEmpty>
      )}
    </PanelSide>
  );
}
