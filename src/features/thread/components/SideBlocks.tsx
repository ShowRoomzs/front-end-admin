import { FOCUS_RING } from "@/common/components/Panel/panelStyle";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

/* 운영팀 채널 · 이슈의 오른쪽 칸(시안 `.is`) */

export function SideBody(props: { children: ReactNode }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-4">
      {props.children}
    </div>
  );
}

const PLAIN_LINK = `rounded-[4px] underline-offset-[3px] hover:underline ${FOCUS_RING}`;

/** 17px 제목 — `to`를 주면 상세로 가는 링크 */
export function SideTitle(props: { to?: string | null; children: ReactNode }) {
  const { to, children } = props;
  return (
    <h2 className="mb-2 break-keep text-[17px] font-semibold leading-[27px] text-sz-n-900 [overflow-wrap:anywhere]">
      {to ? (
        <Link to={to} className={PLAIN_LINK}>
          {children}{" "}
          <span className="text-[13px] font-normal text-sz-n-600">↗</span>
        </Link>
      ) : (
        children
      )}
    </h2>
  );
}

export function SideSection(props: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5 border-t border-sz-n-200 pt-[18px]">
      <h3 className="mb-2 text-[14px] font-semibold leading-[22px] text-sz-n-900">
        {props.title}
      </h3>
      {props.children}
    </section>
  );
}

/** 이름 ↗ 아래에 회색 한 줄 */
export function SideWork(props: { title: string; to: string; note: string }) {
  const { title, to, note } = props;
  return (
    <li className="border-b border-sz-n-100 py-2 last:border-b-0">
      <Link
        to={to}
        className={`text-[14px] leading-[22px] text-sz-n-900 ${PLAIN_LINK}`}
      >
        {title} <span className="text-[12px] text-sz-n-600">↗</span>
      </Link>
      <p className="text-[13px] leading-[21px] tabular-nums text-sz-n-600">
        {note}
      </p>
    </li>
  );
}
