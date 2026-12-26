/*
  심사 화면(브랜드 · 인플루언서 · 변경 요청)이 함께 쓰는 모양 — 시안 02 · 03 · 05의 `.bt` · `.g h4` · `.nt0`.
  파란 테두리는 키보드로 옮겨 갈 때만 보인다(디자인 시스템 14장 「마우스 · 키보드」).
*/

const BT_BASE =
  "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-[6px] border font-medium transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sz-accent-500 disabled:cursor-not-allowed disabled:border-sz-n-200 disabled:bg-sz-n-100 disabled:text-sz-n-400";
const BT_WHITE = "border-sz-n-300 bg-white hover:bg-sz-n-50";

/** 시안 `.bt` — 34px · 13px */
export const REVIEW_BTN = `${BT_BASE} ${BT_WHITE} h-[34px] px-3.5 text-[13px] text-sz-n-900`;
/** 시안 `.bt.p.w` — 승인 */
export const REVIEW_BTN_PRIMARY = `${BT_BASE} h-[34px] min-w-[88px] border-sz-accent-500 bg-sz-accent-500 px-3.5 text-[13px] text-white hover:bg-sz-accent-600`;
/** 시안 `.bt.d.w` — 반려(흰 바탕 · 빨강 글자. 마지막 빨강 버튼은 창 안에만 있다) */
export const REVIEW_BTN_DANGER = `${BT_BASE} ${BT_WHITE} h-[34px] min-w-[88px] px-3.5 text-[13px] text-sz-danger-text`;
/** 시안 `.bt.s` — 28px · 12px */
export const REVIEW_BTN_SM = `${BT_BASE} ${BT_WHITE} h-7 px-2.5 text-[12px] text-sz-n-900`;

/** 창 아래 버튼 — 디자인 시스템 `.btn` 32px · 12px */
const DIALOG_BTN_BASE =
  "inline-flex h-8 items-center rounded-[6px] border px-3.5 text-[12px] font-medium outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sz-accent-500 disabled:cursor-not-allowed disabled:border-sz-n-200 disabled:bg-sz-n-100 disabled:text-sz-n-400";
export const DIALOG_BTN_SECONDARY = `${DIALOG_BTN_BASE} border-sz-n-300 bg-white text-sz-n-900 hover:border-sz-n-400 hover:bg-sz-n-50`;
export const DIALOG_BTN_PRIMARY = `${DIALOG_BTN_BASE} border-sz-accent-500 bg-sz-accent-500 text-white hover:border-sz-accent-600 hover:bg-sz-accent-600`;
export const DIALOG_BTN_DANGER = `${DIALOG_BTN_BASE} border-sz-danger-text bg-sz-danger-text text-white hover:border-[#8f2828] hover:bg-[#8f2828]`;

/** 파란 글자 링크 — 올리면 밑줄 */
export const REVIEW_LINK =
  "rounded-[3px] text-sz-accent-600 underline-offset-[3px] outline-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sz-accent-500";
