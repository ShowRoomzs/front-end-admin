import { FOCUS_RING } from "@/common/components/Panel/panelStyle";
import { cn } from "@/lib/utils";

/** 누르면 크게 열리는 상품 이미지 — 76px(요약) · 56px(브랜드가 고친 내용) */
export default function ProductThumb(props: {
  url: string;
  index: number;
  size: 76 | 56;
  /** 뺀 이미지 「지움」 · 넣은 이미지 「추가」 */
  mark?: "REMOVED" | "ADDED" | null;
  onOpen: () => void;
}) {
  const { url, index, size, mark, onOpen } = props;
  const label =
    mark === "REMOVED"
      ? "지움"
      : mark === "ADDED"
        ? "추가"
        : index === 0
          ? "대표"
          : null;

  return (
    <button
      type="button"
      aria-label={`${index + 1}번째 이미지 크게 보기`}
      onClick={onOpen}
      style={{ width: size, height: size }}
      className={cn(
        "relative shrink-0 cursor-zoom-in overflow-hidden rounded-[6px] border bg-sz-n-200",
        FOCUS_RING,
        mark === "REMOVED"
          ? "border-dashed border-sz-n-500"
          : "border-sz-n-200 hover:border-sz-n-500"
      )}
    >
      <img
        src={url}
        alt=""
        loading="lazy"
        className={cn(
          "size-full object-cover",
          mark === "REMOVED" && "opacity-40"
        )}
      />
      {label && (
        <span
          className={cn(
            "absolute bottom-1 left-1 rounded-[4px] bg-white/90 px-1 text-[11px] leading-4 text-sz-n-900",
            mark && "font-semibold"
          )}
        >
          {label}
        </span>
      )}
    </button>
  );
}
