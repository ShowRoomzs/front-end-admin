import { ModalShell } from "@/common/components/ModalShell/ModalShell";
import { PANEL_BTN, PANEL_BTN_SM } from "@/common/components/Panel/panelStyle";
import { useState } from "react";

export interface PhotoSide {
  title: string;
  urls: Array<string>;
  /** 처음 보일 사진 */
  start: number;
}

function Side(props: { side: PhotoSide }) {
  const { title, urls, start } = props.side;
  const [index, setIndex] = useState(start);
  return (
    <section className="min-w-0">
      <h3 className="mb-2 flex h-7 items-center justify-between text-[13px] font-semibold">
        {title}
        <span className="flex items-center gap-1.5 text-[12px] font-normal tabular-nums text-sz-n-600">
          {urls.length > 1 && (
            <button
              type="button"
              aria-label={`${title} 앞 사진`}
              className={PANEL_BTN_SM}
              disabled={index === 0}
              onClick={() => setIndex(index - 1)}
            >
              ‹
            </button>
          )}
          {index + 1} / {urls.length}
          {urls.length > 1 && (
            <button
              type="button"
              aria-label={`${title} 다음 사진`}
              className={PANEL_BTN_SM}
              disabled={index === urls.length - 1}
              onClick={() => setIndex(index + 1)}
            >
              ›
            </button>
          )}
        </span>
      </h3>
      <img
        src={urls[index]}
        alt={`${title} ${index + 1}`}
        className="h-[420px] w-full rounded-[8px] border border-sz-n-200 bg-sz-n-50 object-contain"
      />
    </section>
  );
}

/** 사진 보기 — 브랜드 사진과 소비자 사진을 나란히 견준다. 한쪽만 있으면 하나만 크게 */
export function PhotoDialog(props: {
  sides: Array<PhotoSide>;
  onClose: () => void;
}) {
  const { onClose } = props;
  const sides = props.sides.filter((side) => side.urls.length > 0);
  return (
    <ModalShell
      isOpen
      title="사진 보기"
      width={920}
      onClose={onClose}
      footer={
        <button type="button" className={PANEL_BTN} onClick={onClose}>
          닫기
        </button>
      }
    >
      <div className={sides.length > 1 ? "grid grid-cols-2 gap-5" : undefined}>
        {sides.map((side) => (
          <Side key={side.title} side={side} />
        ))}
      </div>
    </ModalShell>
  );
}
