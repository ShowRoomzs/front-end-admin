import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import { PANEL_BTN } from "@/common/components/Panel/panelStyle";

/** 목록에 줄이 없을 때 — 불러오는 중 · 오류 · 빈 목록 */
export function ListPlaceholder(props: {
  isError: boolean;
  isPending: boolean;
  onRetry: () => unknown;
  emptyTitle: string;
  emptyNote?: string;
}) {
  const { isError, isPending, onRetry, emptyTitle, emptyNote } = props;
  if (isError) {
    return (
      <PanelEmpty
        title="목록을 불러오지 못했습니다"
        action={
          <button
            type="button"
            className={PANEL_BTN}
            onClick={() => void onRetry()}
          >
            다시 불러오기
          </button>
        }
      >
        잠시 뒤 다시 시도해 주세요
      </PanelEmpty>
    );
  }
  if (isPending) return <PanelEmpty>불러오는 중…</PanelEmpty>;
  return <PanelEmpty title={emptyTitle}>{emptyNote}</PanelEmpty>;
}

/** 검색 결과가 없을 때 */
export function SearchEmpty(props: {
  keyword: string;
  /** 「주문」 */
  noun: string;
  /** 「주문번호, 받는 사람, 송장번호로 찾습니다」 */
  hint: string;
  onClear: () => void;
}) {
  const { keyword, noun, hint, onClear } = props;
  return (
    <PanelEmpty
      title={`「${keyword}」에 맞는 ${noun} 없습니다`}
      action={
        <button type="button" className={PANEL_BTN} onClick={onClear}>
          검색 지우기
        </button>
      }
    >
      {hint}
    </PanelEmpty>
  );
}
