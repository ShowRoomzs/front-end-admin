import { createContext } from "react";

/** 오른쪽에서 누른 항목 — 계약서의 그 자리에 테두리를 그린다 */
export const ActiveKey = createContext<string | null>(null);

export const TABLE =
  "my-2 w-full border-collapse text-[12px] leading-[18px] [&_td]:border [&_td]:border-sz-n-300 [&_td]:px-2 [&_td]:py-1.5 [&_th]:border [&_th]:border-sz-n-300 [&_th]:bg-sz-n-100 [&_th]:px-2 [&_th]:py-1.5 [&_th]:font-normal [&_th]:text-sz-n-700";
export const PAPER =
  "mx-auto max-w-[640px] break-keep border border-sz-n-200 bg-white px-11 text-[12.5px] leading-5 text-sz-n-700";
