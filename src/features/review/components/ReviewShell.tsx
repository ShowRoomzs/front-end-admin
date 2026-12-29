import {
  PageTitleBar,
  PanelSearch,
} from "@/common/components/Panel/PageTitleBar";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import type { ComponentProps, ReactNode } from "react";

/**
 * 심사 화면 틀(시안 02 · 03 · 05) — 신청 목록 320, 신청 내용, 확인할 것 360.
 * `children`은 `PanelMain hasLeftLine` + `PanelSide`이거나, 열 신청이 없으면 `ReviewEmpty` 하나다.
 */
export default function ReviewShell(props: {
  /** 왼쪽 메뉴 이름과 같다 */
  title: string;
  /** 검색칸 안내 — 「브랜드명」 */
  searchLabel: string;
  keyword: string;
  onSearch: (keyword: string) => void;
  list: ReactNode;
  children: ReactNode;
}) {
  const { title, searchLabel, keyword, onSearch, list, children } = props;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageTitleBar title={title}>
        <PanelSearch
          // 주소의 검색어가 바뀌면(뒤로 가기 · 검색어 지우기) 입력칸도 맞춘다
          key={keyword}
          keyword={keyword}
          placeholder={searchLabel}
          ariaLabel={`${searchLabel} 검색`}
          onSearch={onSearch}
        />
      </PageTitleBar>
      <SplitPanel layout="three">
        <PanelMain>{list}</PanelMain>
        {children}
      </SplitPanel>
    </div>
  );
}

/** 가운데 · 오른쪽 칸을 합친 안내 */
export function ReviewEmpty(props: ComponentProps<typeof PanelEmpty>) {
  return (
    <div className="col-span-2 flex min-w-0 flex-col border-l border-sz-n-200">
      <PanelEmpty {...props} />
    </div>
  );
}
