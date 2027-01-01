import {
  PageTitleBar,
  PanelSearch,
} from "@/common/components/Panel/PageTitleBar";
import { PanelToolbar } from "@/common/components/Panel/PanelToolbar";
import { SplitPanel } from "@/common/components/Panel/SplitPanel";
import IssuePanels from "@/features/thread/components/IssuePanels";
import PairPanels from "@/features/thread/components/PairPanels";
import { useSearchParams } from "react-router-dom";

type IssueTab = "issue" | "thread";

/**
 * 이슈·스레드(시안 20b). 다른 화면은 이름만 붙여 `?keyword=`로 들어오므로
 * 구분 없이 검색어만 있으면 「스레드」로 연다.
 */
export default function IssuePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const keyword = searchParams.get("keyword") ?? "";
  const tabParam = searchParams.get("tab");
  const tab: IssueTab =
    tabParam === "issue" || tabParam === "thread"
      ? tabParam
      : keyword
        ? "thread"
        : "issue";
  const rawSelected = Number(searchParams.get("sel"));
  const selectedParam =
    Number.isInteger(rawSelected) && rawSelected > 0 ? rawSelected : null;

  const write = (
    nextTab: IssueTab,
    nextKeyword: string,
    selected: number | null,
    replace = false
  ) => {
    const next = new URLSearchParams({ tab: nextTab });
    if (nextKeyword) next.set("keyword", nextKeyword);
    if (selected !== null) next.set("sel", String(selected));
    setSearchParams(next, { replace });
  };

  const panels = {
    toolbar: (
      <PanelToolbar<IssueTab>
        tabs={[
          {
            value: "issue",
            label: "이슈",
            count: undefined,
            isCountHidden: true,
          },
          {
            value: "thread",
            label: "스레드",
            count: undefined,
            isCountHidden: true,
          },
        ]}
        value={tab}
        onChange={(next) => write(next, "", null)}
      />
    ),
    keyword,
    selectedParam,
    onSelect: (id: number) => write(tab, keyword, id, true),
  };

  return (
    <>
      <PageTitleBar title="이슈·스레드">
        <PanelSearch
          key={`${tab}|${keyword}`}
          keyword={keyword}
          placeholder={
            tab === "issue"
              ? "공구 · 브랜드 · 쇼룸 · 정산번호"
              : "브랜드 · 쇼룸 · 공구 · 계약번호"
          }
          ariaLabel="이슈·스레드 검색"
          onSearch={(next) =>
            write(tab, next, tab === "issue" ? selectedParam : null)
          }
        />
      </PageTitleBar>
      <SplitPanel layout="three">
        {tab === "issue" ? (
          <IssuePanels {...panels} />
        ) : (
          <PairPanels {...panels} />
        )}
      </SplitPanel>
    </>
  );
}
