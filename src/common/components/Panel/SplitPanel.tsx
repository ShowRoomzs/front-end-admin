import type { ReactNode } from "react";

/** 오른쪽 칸 폭 — 회원 목록 420 · 상품 관리 440 · 상세 화면 380 */
export type PanelSideWidth = 380 | 420 | 440;

/*
  좁은 창에서는 오른쪽 칸이 먼저 360px까지 줄고, 그래도 모자라면 본문이 가로로 스크롤된다.
  왼쪽 최소 600px = 가장 넓은 고정 열 묶음(상품 관리)에 이름 열이 남는 폭.
*/
const COLUMNS: Record<PanelSideWidth, string> = {
  380: "grid-cols-[minmax(600px,1fr)_minmax(340px,380px)]",
  420: "grid-cols-[minmax(600px,1fr)_minmax(360px,420px)]",
  440: "grid-cols-[minmax(600px,1fr)_minmax(360px,440px)]",
};

/**
 * 시안 `.pn.m1` · `.pn.d1` — 왼쪽 표(또는 상세 본문) + 오른쪽 요약을 한 틀에 담는다.
 * 남은 화면 높이를 채우고 넘치는 내용은 각 칸 안에서만 스크롤한다.
 */
export function SplitPanel(props: {
  sideWidth: PanelSideWidth;
  children: ReactNode;
}) {
  const { sideWidth, children } = props;

  return (
    <div
      className={`grid min-h-[480px] w-full min-w-[962px] flex-1 grid-rows-[minmax(0,1fr)] overflow-hidden rounded-[8px] border border-sz-n-200 bg-white ${COLUMNS[sideWidth]}`}
    >
      {children}
    </div>
  );
}

/** 왼쪽 칸 — 위(탭 줄 · 숫자 칸)와 아래(쪽)는 고정, 가운데만 스크롤 */
export function PanelMain(props: { children: ReactNode }) {
  return <div className="flex min-h-0 min-w-0 flex-col">{props.children}</div>;
}
