import {
  FOCUS_RING_INSET,
  PANEL_BTN_SM,
} from "@/common/components/Panel/panelStyle";
import { monthDayTime } from "@/features/contract/utils/datetime";
import { hasOpened, taskOf, type Detail } from "@/features/groupBuy/utils/view";
import { joinDot } from "@/features/contract/utils/view";
import { cn } from "@/lib/utils";

export type DetailTab = "post" | "sales";

/** 상세 왼쪽 맨 위 글자 줄(46px) — 게시물 · 판매 현황, 게시물일 때 오른쪽에 등록 시각과 노출 버튼 */
export default function PostToolbar(props: {
  detail: Detail;
  tab: DetailTab;
  onChangeTab: (tab: DetailTab) => void;
  isUnhiding: boolean;
  onHide: () => void;
  onUnhide: () => void;
}) {
  const { detail, tab, onChangeTab, isUnhiding, onHide, onUnhide } = props;
  const { post, permissions } = detail;
  const tabs: Array<{ value: DetailTab; label: string }> = [
    { value: "post", label: "게시물" },
    ...(hasOpened(detail)
      ? [{ value: "sales" as const, label: "판매 현황" }]
      : []),
  ];

  return (
    <div className="flex h-[46px] shrink-0 items-center gap-1 border-b border-sz-n-200 px-3 text-[13px]">
      <div role="tablist" className="flex gap-1">
        {tabs.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => onChangeTab(value)}
            className={cn(
              "h-7 cursor-pointer whitespace-nowrap rounded-[6px] px-2",
              FOCUS_RING_INSET,
              tab === value
                ? "font-semibold text-sz-accent-600 hover:bg-sz-accent-50"
                : "text-sz-n-600 hover:bg-sz-n-100 hover:text-sz-n-900"
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "post" && (
        <div className="ml-auto flex items-center gap-2.5 whitespace-nowrap pr-2 text-[12px] tabular-nums text-sz-n-600">
          {post.submittedAt &&
            joinDot(
              `등록 ${monthDayTime(post.submittedAt)}`,
              post.editCount > 0 ? `수정 ${post.editCount}회` : "수정 없음"
            )}
          {permissions.canHidePost && (
            <button type="button" className={PANEL_BTN_SM} onClick={onHide}>
              게시물 노출 중지
            </button>
          )}
          {/* 수정을 확인할 차례면 오른쪽 아래에 같은 버튼이 있다 */}
          {permissions.canUnhidePost &&
            taskOf(detail) !== "POST_FIX_REVIEW" && (
              <button
                type="button"
                className={PANEL_BTN_SM}
                disabled={isUnhiding}
                onClick={onUnhide}
              >
                다시 노출
              </button>
            )}
        </div>
      )}
    </div>
  );
}
