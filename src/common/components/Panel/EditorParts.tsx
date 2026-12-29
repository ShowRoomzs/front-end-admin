import type { ReactNode } from "react";

/*
  쓰는 화면(시안 08 · 09 · `SplitPanel layout="editor"`)의 오른쪽 칸 — 제목 · 입력 칸.
  맨 아래 버튼 줄은 `PanelActions`를 쓴다.
*/

/** 시안 `.iq` · `.fe .msel` — 36px 입력 칸. 폭과 안쪽 여백은 쓰는 곳에서 정한다 */
export const EDITOR_INPUT_CLASS =
  "h-9 rounded-[6px] border border-sz-n-300 bg-white text-[14px] text-sz-n-900 outline-none placeholder:text-sz-n-500 focus:border-sz-accent-500";

/** 시안 `.fe` — 넘치면 이 칸만 스크롤한다 */
export function EditorBody(props: { children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 pt-5 [&>*]:shrink-0">
      {props.children}
    </div>
  );
}

/** 시안 `.fe .hd` — 「공지 수정 게시 중」과 회색 한 줄. `note`를 주면 아랫줄에 놓는다 */
export function EditorTitle(props: {
  title: string;
  status?: ReactNode;
  meta?: ReactNode;
  note?: ReactNode;
}) {
  const { title, status, meta, note } = props;
  return (
    <div className="shrink-0">
      <div className="flex items-baseline gap-2.5">
        <h2 className="text-[17px] font-semibold leading-6 text-sz-n-900">
          {title}
        </h2>
        {status}
        {meta && (
          <span className="text-[12px] tabular-nums text-sz-n-600">{meta}</span>
        )}
      </div>
      {note && (
        <p className="mt-0.5 text-[12px] leading-[19px] tabular-nums text-sz-n-600">
          {note}
        </p>
      )}
    </div>
  );
}
