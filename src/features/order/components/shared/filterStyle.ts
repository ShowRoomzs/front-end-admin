import { FOCUS_RING } from "@/common/components/Panel/panelStyle";

/** 시안 `.fsel` — 조건 줄의 셀렉트 · 버튼(32px) */
export const FILTER_CONTROL = `inline-flex h-8 cursor-pointer items-center rounded-[6px] border border-sz-n-300 bg-white pl-2.5 text-[13px] text-sz-n-900 hover:border-sz-n-400 ${FOCUS_RING}`;
/** 버튼 아래로 열리는 작은 창 */
export const POPOVER =
  "absolute top-full z-20 mt-1 rounded-[8px] border border-sz-n-300 bg-white shadow-[0_8px_24px_rgba(20,24,40,0.14)]";
/** 창 · 오른쪽 칸의 한 줄 입력(32px) */
export const MODAL_INPUT =
  "h-8 w-full rounded-[6px] border border-sz-n-300 bg-white px-2.5 text-[13px] tabular-nums text-sz-n-900 outline-none placeholder:text-sz-n-500 focus:border-sz-accent-500 aria-invalid:border-sz-danger-text disabled:bg-sz-n-50 disabled:text-sz-n-500";
