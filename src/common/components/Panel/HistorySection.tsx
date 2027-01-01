import { PanelSection } from "@/common/components/Panel/PanelSide";
import { LINK_CLASS } from "@/common/components/Panel/panelStyle";
import { formatEventTime } from "@/common/utils/dueText";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

const COLLAPSED_COUNT = 3;
const STEP = 20;

export interface HistoryEntry {
  key: string | number;
  /** 「미진열 · 표시·광고 위반 의심」 */
  label: ReactNode;
  at: string | null;
  /** 「김운영」 · 「데일리랩」 */
  actor?: string | null;
}

interface HistorySectionProps {
  /** 최신순 */
  items: Array<HistoryEntry>;
  /** 서버가 쪽으로 나눠 주면 전체 건수. 비우면 `items`가 전부다 */
  total?: number;
  /** 펼친 뒤 받아 둔 것보다 더 필요할 때 — 다음 쪽을 불러온다 */
  onLoadMore?: () => void;
  /** 회원 상세처럼 이력이 길게 쌓이는 화면 — 3건만 보이고 접는다 */
  isCollapsible?: boolean;
}

/**
 * 처리 이력 — 모두 펼쳐 보이고 끝까지 내리면 20건씩 더 보인다.
 * 접는 화면(`isCollapsible`)은 최신 3건만 보이고 4건부터 「이전 이력 N건 보기」로 펼친다. 고른 줄이 바뀌면 다시 접히게 `key={ID}`를 준다.
 */
export function HistorySection(props: HistorySectionProps) {
  const {
    items,
    total = items.length,
    onLoadMore,
    isCollapsible = false,
  } = props;
  const [visible, setVisible] = useState(
    isCollapsible ? COLLAPSED_COUNT : STEP
  );
  const endRef = useRef<HTMLDivElement>(null);
  const isOpen = visible > COLLAPSED_COUNT;
  const hasMore = isOpen && visible < total;

  // 이어서 받아야 하는 만큼 못 받았으면 다음 쪽을 부른다
  const isShort = isOpen && items.length < Math.min(visible, total);
  useEffect(() => {
    if (isShort) onLoadMore?.();
  }, [isShort, onLoadMore]);

  useEffect(() => {
    const end = endRef.current;
    if (!end || !hasMore) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setVisible((count) => count + STEP);
      }
    });
    observer.observe(end);
    return () => observer.disconnect();
    // 한 번 늘린 뒤에도 끝이 계속 보이면 다시 재야 해서 visible마다 새로 건다
  }, [hasMore, visible, items.length]);

  return (
    <PanelSection title="처리 이력">
      {items.length === 0 ? (
        <p className="text-[13px] leading-5 text-sz-n-600">없음</p>
      ) : (
        items.slice(0, visible).map((item) => (
          <p
            key={item.key}
            className="mb-1.5 flex justify-between gap-2.5 text-[13px] leading-5 text-sz-n-900"
          >
            <span className="min-w-0 break-keep">{item.label}</span>
            <span className="shrink-0 text-[12px] tabular-nums text-sz-n-600">
              {[formatEventTime(item.at), item.actor]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </p>
        ))
      )}
      {hasMore && <div ref={endRef} className="h-px" />}
      {isCollapsible && total > COLLAPSED_COUNT && (
        <button
          type="button"
          className={`${LINK_CLASS} text-[12px]`}
          onClick={() => setVisible(isOpen ? COLLAPSED_COUNT : STEP)}
        >
          {isOpen ? "접기" : `이전 이력 ${total - COLLAPSED_COUNT}건 보기`}
        </button>
      )}
    </PanelSection>
  );
}
