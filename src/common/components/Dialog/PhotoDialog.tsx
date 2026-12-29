import { ModalShell } from "@/common/components/ModalShell/ModalShell";
import { FOCUS_RING, PANEL_BTN } from "@/common/components/Panel/panelStyle";
import { useEffect, useState } from "react";

/** 시안 06 A3 · 07 A4 — 사진 보기(720). ‹ › 버튼이나 왼쪽 · 오른쪽 방향키로 넘긴다 */
export function PhotoDialog(props: {
  urls: Array<string>;
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) {
  const { urls, index, onIndexChange, onClose } = props;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" && index > 0) onIndexChange(index - 1);
      if (event.key === "ArrowRight" && index < urls.length - 1) {
        onIndexChange(index + 1);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [index, onIndexChange, urls.length]);

  return (
    <ModalShell
      isOpen
      title="사진 보기"
      width={720}
      onClose={onClose}
      footer={
        <button type="button" className={PANEL_BTN} onClick={onClose}>
          닫기
        </button>
      }
    >
      <div className="relative h-[480px] max-h-[56vh]">
        <img
          src={urls[index]}
          alt={`사진 ${index + 1}`}
          className="absolute inset-0 size-full object-contain"
        />
      </div>
      {urls.length > 1 && (
        <div className="mt-3 flex items-center justify-center gap-3 text-[13px] tabular-nums text-sz-n-900">
          <button
            type="button"
            aria-label="이전 사진"
            className={PANEL_BTN}
            disabled={index === 0}
            onClick={() => onIndexChange(index - 1)}
          >
            ‹
          </button>
          {index + 1} / {urls.length}
          <button
            type="button"
            aria-label="다음 사진"
            className={PANEL_BTN}
            disabled={index === urls.length - 1}
            onClick={() => onIndexChange(index + 1)}
          >
            ›
          </button>
        </div>
      )}
    </ModalShell>
  );
}

/** 시안 `.phs` — 문의에 붙은 사진(120 × 91). 누르면 크게 열린다. 없으면 그리지 않는다 */
export function PhotoStrip(props: { urls: Array<string> | null }) {
  const urls = props.urls ?? [];
  const [index, setIndex] = useState<number | null>(null);
  if (urls.length === 0) return null;

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {urls.map((url, order) => (
        <button
          key={`${url}-${order}`}
          type="button"
          aria-label={`사진 ${order + 1} 크게 보기`}
          onClick={() => setIndex(order)}
          className={`h-[91px] w-[120px] cursor-pointer overflow-hidden rounded-[6px] border border-sz-n-200 bg-sz-n-100 hover:border-sz-n-400 ${FOCUS_RING}`}
        >
          <img src={url} alt="" className="size-full object-cover" />
        </button>
      ))}
      {index !== null && (
        <PhotoDialog
          urls={urls}
          index={index}
          onIndexChange={setIndex}
          onClose={() => setIndex(null)}
        />
      )}
    </div>
  );
}
