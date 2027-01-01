import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/** 시안 `.sd` — 오른쪽 칸. 머리 · 아래 버튼 줄은 고정, 본문만 스크롤 */
export function PanelSide(props: { children: ReactNode }) {
  return (
    <aside className="flex min-h-0 min-w-0 flex-col border-l border-sz-n-200">
      {props.children}
    </aside>
  );
}

/** 시안 `.sd .hd` — 이름 17px + 「상태 · 브랜드 ↗ · 번호 복사」 한 줄 */
export function PanelSideHeader(props: {
  title: string;
  meta?: ReactNode;
  /** 오른쪽 「상세 보기 ↗」(13px · `LINK_CLASS`) */
  action?: ReactNode;
}) {
  const { title, meta, action } = props;

  return (
    <div className="shrink-0 border-b border-sz-n-200 px-5 py-3.5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 text-[17px] font-semibold leading-[27px] text-sz-n-900 [overflow-wrap:anywhere]">
          {title}
        </h2>
        {action && (
          <span className="shrink-0 whitespace-nowrap text-[13px]">
            {action}
          </span>
        )}
      </div>
      {meta && (
        <p className="mt-0.5 text-[12px] leading-[1.6] text-sz-n-600">{meta}</p>
      )}
    </div>
  );
}

/**
 * 시안 `.sd .bd` — `PanelSection`을 쌓는다.
 * 다른 줄을 고르면 맨 위부터 보이게 `key={고른 ID}`를 준다.
 */
export function PanelSideBody(props: { children: ReactNode }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-1">
      {props.children}
    </div>
  );
}

/** 시안 `.sd section` — 제목 13px/600, 섹션 사이 n-200 선 */
export function PanelSection(props: {
  title: ReactNode;
  /** 제목 옆 12px 회색(「화장품 양식」) */
  note?: ReactNode;
  /** 제목 줄 오른쪽 끝(「메모 쓰기」) */
  action?: ReactNode;
  children?: ReactNode;
}) {
  const { title, note, action, children } = props;

  return (
    <section className="border-t border-sz-n-200 pb-3.5 pt-3 first:border-t-0">
      <h3 className="mb-1 flex items-center text-[13px] font-semibold leading-6 text-sz-n-900">
        <span className="shrink-0">{title}</span>
        {note && (
          <small className="ml-2 text-[12px] font-normal text-sz-n-600">
            {note}
          </small>
        )}
        {action && <span className="ml-auto pl-2 font-normal">{action}</span>}
      </h3>
      {children}
    </section>
  );
}

const KV_COLUMNS = {
  92: "grid-cols-[92px_minmax(0,1fr)]",
  // 신청 심사(02 · 03 · 05) — 줄 높이 30
  104: "grid-cols-[104px_minmax(0,1fr)] [&>*]:py-[5px]",
  116: "grid-cols-[116px_minmax(0,1fr)]",
  128: "grid-cols-[128px_minmax(0,1fr)]",
} as const;

/** 시안 `.kv0` — 이름 · 값 두 열. 이름 폭은 요약 92 · 심사 104 · 상세 오른쪽 116 · 상세 왼쪽 128 */
export function KvList(props: {
  labelWidth?: keyof typeof KV_COLUMNS;
  children: ReactNode;
}) {
  const { labelWidth = 92, children } = props;

  return (
    <dl
      className={cn(
        "grid gap-x-3 text-[13px] leading-5",
        KV_COLUMNS[labelWidth]
      )}
    >
      {children}
    </dl>
  );
}

export function KvRow(props: { label: ReactNode; children: ReactNode }) {
  return (
    <>
      <dt className="break-keep py-1 text-sz-n-600">{props.label}</dt>
      <dd className="whitespace-pre-line break-keep py-1 tabular-nums text-sz-n-900 [overflow-wrap:anywhere]">
        {props.children}
      </dd>
    </>
  );
}

/**
 * 시안 `.sd .ac` — 오른쪽 칸 맨 아래 결정 버튼 줄(60px). 버튼은 오른쪽에 모으고 마지막이 파란 버튼.
 * `note`는 왼쪽 12px 안내, `left`는 왼쪽 끝 버튼(결정할 일이 있을 때의 [이용 정지]).
 */
export function PanelActions(props: {
  note?: ReactNode;
  left?: ReactNode;
  children?: ReactNode;
}) {
  const { note, left, children } = props;

  return (
    <div className="flex h-[60px] shrink-0 items-center gap-2 border-t border-sz-n-200 px-5 [&_button:not([role=dialog]_*)]:min-w-[92px]">
      <span className="mr-auto text-[12px] leading-[18px] text-sz-n-600">
        {left}
        {note}
      </span>
      {children}
    </div>
  );
}

/** 시안 13 · 15 · 18 `.sd .ac` — 상세 화면 오른쪽 칸 맨 아래 「계정 관리 [이용 정지]」(60px) */
export function PanelFooterRow(props: { label: string; children: ReactNode }) {
  return (
    <div className="flex h-[60px] shrink-0 items-center justify-between border-t border-sz-n-200 px-5 text-[13px] text-sz-n-900 [&_button]:min-w-[92px]">
      {props.label}
      {props.children}
    </div>
  );
}
