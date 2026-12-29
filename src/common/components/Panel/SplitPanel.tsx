import type { ReactNode } from "react";

/**
 * 판을 나누는 폭(DS 14장)
 * - `single` 표 하나
 * - `side` 표 + 요약 360
 * - `three` 목록 320 + 내용 + 확인 360(신청을 하나씩 처리하는 화면 · 약관). 창 폭 1350 아래에서는 280 · 320
 * - `editor` 목록 520 + 쓰는 칸(공지 · FAQ)
 * - `list` 목록 320 + 내용(약관 · 채널)
 * - `detail` 상세 + 요약 400
 */
export type SplitPanelLayout =
  "single" | "side" | "three" | "editor" | "list" | "detail";

/* 창이 좁으면 가운데(왼쪽) 칸이 최소 폭까지 줄고, 그래도 모자라면 본문이 가로로 스크롤된다 */
const COLUMNS: Record<SplitPanelLayout, string> = {
  single: "min-w-[720px] grid-cols-[minmax(0,1fr)]",
  side: "min-w-[962px] grid-cols-[minmax(0,1fr)_360px]",
  three:
    "min-w-[962px] grid-cols-[280px_minmax(0,1fr)_320px] min-[1350px]:min-w-[1062px] min-[1350px]:grid-cols-[320px_minmax(0,1fr)_360px]",
  editor: "min-w-[962px] grid-cols-[520px_minmax(0,1fr)]",
  list: "min-w-[800px] grid-cols-[320px_minmax(0,1fr)]",
  detail: "min-w-[992px] grid-cols-[minmax(0,1fr)_400px]",
};

/**
 * 흰 판 하나를 세로줄로 나눈다. 남은 화면 높이를 채우고 넘치는 내용은 각 칸 안에서만 스크롤한다.
 * 칸은 차례대로 `PanelMain`(목록 · 내용) · `PanelSide`(오른쪽 요약)를 놓는다.
 */
export function SplitPanel(props: {
  layout: SplitPanelLayout;
  children: ReactNode;
}) {
  const { layout, children } = props;

  return (
    <div
      className={`grid min-h-[480px] w-full flex-1 grid-rows-[minmax(0,1fr)] overflow-hidden rounded-[8px] border border-sz-n-200 bg-white ${COLUMNS[layout]}`}
    >
      {children}
    </div>
  );
}

/** 왼쪽 · 가운데 칸 — 위(글자 줄 · 숫자 칸)와 아래(쪽)는 고정, 가운데만 스크롤. 둘째 칸이면 왼쪽 선을 그린다 */
export function PanelMain(props: {
  hasLeftLine?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`flex min-h-0 min-w-0 flex-col ${props.hasLeftLine ? "border-l border-sz-n-200" : ""}`}
    >
      {props.children}
    </div>
  );
}
