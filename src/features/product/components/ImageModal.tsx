import { ModalShell } from "@/common/components/ModalShell/ModalShell";
import { PANEL_BTN_SM } from "@/common/components/Panel/panelStyle";
import { useEffect } from "react";

interface ImageModalProps {
  title: string;
  urls: Array<string>;
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

/** 시안 M3 — 상품 이미지 크게 보기. ‹ › 버튼이나 왼쪽 · 오른쪽 방향키로 넘긴다 */
export default function ImageModal(props: ImageModalProps) {
  const { title, urls, index, onIndexChange, onClose } = props;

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
    <ModalShell isOpen title={title} width={720} onClose={onClose}>
      <div className="relative h-[560px] max-h-[60vh] overflow-hidden rounded-[6px] bg-sz-n-200">
        <img
          src={urls[index]}
          alt={index === 0 ? "대표 이미지" : `이미지 ${index + 1}`}
          className="absolute inset-0 size-full object-contain"
        />
      </div>
      <div className="mt-3 flex items-center justify-center gap-3 text-[13px] tabular-nums text-sz-n-700">
        <button
          type="button"
          aria-label="이전 이미지"
          className={PANEL_BTN_SM}
          disabled={index === 0}
          onClick={() => onIndexChange(index - 1)}
        >
          ‹
        </button>
        {index + 1} / {urls.length}
        <button
          type="button"
          aria-label="다음 이미지"
          className={PANEL_BTN_SM}
          disabled={index === urls.length - 1}
          onClick={() => onIndexChange(index + 1)}
        >
          ›
        </button>
      </div>
    </ModalShell>
  );
}
