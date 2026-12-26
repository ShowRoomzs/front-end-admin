/*
  새 화면 규칙(DS 14장 · 1226) 공통 값 — 목록+요약 화면(04 · 12 · 14 · 16)과 상세 화면(13 · 15 · 18).
  배지를 쓰지 않고 상태를 글자로 적는다. 빨강은 기한을 넘긴 일과 실패에만.
*/
import { DS_BTN_DISABLED } from "@/common/constants/buttonStyle";

/** 키보드로 옮겨 갈 때만 보이는 파란 테두리(2px) */
export const FOCUS_RING =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sz-accent-500";
/** 줄 · 탭처럼 칸을 가득 채우는 것 — 테두리를 안쪽에 그린다 */
export const FOCUS_RING_INSET =
  "outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sz-accent-500";

/** 파란 글자 — 마우스를 올리면 밑줄. 글자 크기는 쓰는 곳에서 정한다 */
export const LINK_CLASS = `cursor-pointer text-sz-accent-600 underline-offset-[3px] hover:text-[#24388a] hover:underline focus-visible:rounded-[4px] ${FOCUS_RING}`;

const BTN_BASE = `inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-[6px] border font-medium transition-colors ${FOCUS_RING} ${DS_BTN_DISABLED}`;
const BTN_MD = `${BTN_BASE} h-[34px] px-3.5 text-[13px]`;
const BTN_SM = `${BTN_BASE} h-7 px-2.5 text-[12px]`;
const SECONDARY =
  "border-sz-n-300 bg-white text-sz-n-900 hover:border-sz-n-400 hover:bg-sz-n-50";
const PRIMARY =
  "border-sz-accent-500 bg-sz-accent-500 text-white hover:border-sz-accent-600 hover:bg-sz-accent-600";

/** 시안 `.bt` 34px — 검색 · 처리 · 창 버튼 */
export const PANEL_BTN = `${BTN_MD} ${SECONDARY}`;
/** 시안 `.bt.p` */
export const PANEL_BTN_PRIMARY = `${BTN_MD} ${PRIMARY}`;
/** 시안 `.bt.r0` — 되돌릴 수 없는 처리의 마지막 버튼에만 */
export const PANEL_BTN_DANGER = `${BTN_MD} border-sz-danger-text bg-sz-danger-text text-white hover:border-[#8f2828] hover:bg-[#8f2828]`;
/** 시안 `.bt.s` 28px — 메모 [취소][저장] */
export const PANEL_BTN_SM = `${BTN_SM} ${SECONDARY}`;
export const PANEL_BTN_SM_PRIMARY = `${BTN_SM} ${PRIMARY}`;

/** 상태 글자 — 활성 · 탈퇴 · 진열 · 없음은 회색, 나머지는 기본 글자색 */
export const TEXT_QUIET = "text-sz-n-600";
/** 0 · 품절처럼 더 흐린 값 */
export const TEXT_FAINT = "text-sz-n-500";
/** 기한을 넘긴 일 · 실패 */
export const TEXT_OVER = "font-semibold text-sz-danger-text";
