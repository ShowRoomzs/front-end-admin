import { DetailTitleBar } from "@/common/components/Panel/PageTitleBar";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import { PANEL_BTN } from "@/common/components/Panel/panelStyle";

/** 회원 상세를 불러오는 중이거나 불러오지 못했을 때(시안 13 · 15 · 18 E1) */
export function MemberDetailPlaceholder(props: {
  /** 「브랜드」 */
  noun: string;
  listPath: string;
  isLoading: boolean;
  onRetry: () => void;
}) {
  const { noun, listPath, isLoading, onRetry } = props;

  return (
    <>
      <DetailTitleBar
        title={noun}
        listPath={listPath}
        backLabel={`${noun} 목록으로`}
      />
      <div className="flex min-h-[480px] w-full flex-1 flex-col rounded-[8px] border border-sz-n-200 bg-white">
        {isLoading ? (
          <PanelEmpty>불러오는 중…</PanelEmpty>
        ) : (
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
        )}
      </div>
    </>
  );
}
