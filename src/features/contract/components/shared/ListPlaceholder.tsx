import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import { PANEL_BTN } from "@/common/components/Panel/panelStyle";

/** 「세럼」과 · 「예린뷰티」와 — 한글이 아니면 「과」 */
function withParticle(word: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code < 11172 && code % 28 === 0 ? "와" : "과";
}

/** 줄이 없을 때 표 자리 — 불러오는 중 · 오류 · 검색 결과 없음 · 빈 목록 */
export default function ListPlaceholder(props: {
  /** 「계약을」 */
  nounObject: string;
  /** 「계약이」 */
  nounSubject: string;
  /** 「공구명, 브랜드명, 인플루언서명, 계약번호로 찾습니다」 */
  searchHint: string;
  isLoading: boolean;
  isError: boolean;
  keyword: string;
  /** 처리할 일 목록이면 「처리할 일이 없습니다」 */
  isTask: boolean;
  onRetry: () => void;
  onClearKeyword: () => void;
}) {
  const { nounObject, nounSubject, searchHint, keyword, isTask } = props;

  if (props.isError) {
    return (
      <PanelEmpty
        title={`${nounObject} 불러오지 못했습니다`}
        action={
          <button type="button" className={PANEL_BTN} onClick={props.onRetry}>
            다시 불러오기
          </button>
        }
      >
        잠시 뒤 다시 시도해 주세요
      </PanelEmpty>
    );
  }
  if (props.isLoading) return <PanelEmpty>불러오는 중…</PanelEmpty>;
  if (keyword) {
    return (
      <PanelEmpty
        title={`「${keyword}」${withParticle(keyword)} 맞는 ${nounSubject} 없습니다`}
        action={
          <button
            type="button"
            className={PANEL_BTN}
            onClick={props.onClearKeyword}
          >
            검색 지우기
          </button>
        }
      >
        {searchHint}
      </PanelEmpty>
    );
  }
  return (
    <PanelEmpty
      title={isTask ? "처리할 일이 없습니다" : `${nounSubject} 없습니다`}
    />
  );
}
