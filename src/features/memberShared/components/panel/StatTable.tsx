import { columnWidth } from "@/common/components/Panel/columnWidth";
import {
  FOCUS_RING_INSET,
  LINK_CLASS,
} from "@/common/components/Panel/panelStyle";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";

export interface StatColumn<R> {
  key: string;
  header: string;
  /** px. 첫 열은 비워 남는 폭을 쓴다 */
  width?: number;
  /** 창 폭 1280에서의 폭 */
  narrowWidth?: number;
  align?: "right";
  render: (row: R) => ReactNode;
}

interface StatTableProps<R> {
  columns: Array<StatColumn<R>>;
  /** 불러오는 중이면 `undefined` */
  rows: Array<R> | undefined;
  isError?: boolean;
  rowKey: (row: R) => number | string;
  /** 줄을 누르면 가는 곳 */
  rowPath?: (row: R) => string | null;
  /** 끝난 것 — 회색 줄 */
  isQuietRow?: (row: R) => boolean;
  empty: string;
  /** 왼쪽 아래 12px 글 */
  note?: ReactNode;
  /** 오른쪽 아래 「공구 관리에서 모두 보기 ↗」 */
  links?: Array<{ label: string; to: string }>;
}

/** 시안 `.ls .mt` — 상세의 숫자 아래 표(줄 40px · 머리 고정). 줄을 누르면 그 건으로 간다 */
export function StatTable<R>(props: StatTableProps<R>) {
  const {
    columns,
    rows,
    isError = false,
    rowKey,
    rowPath,
    isQuietRow,
    empty,
    note,
    links = [],
  } = props;
  const navigate = useNavigate();

  if (!rows || rows.length === 0) {
    return (
      <p className="pt-[104px] text-center text-[13px] text-sz-n-600">
        {isError
          ? "불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요"
          : rows
            ? empty
            : "불러오는 중…"}
      </p>
    );
  }

  return (
    <>
      <table className="w-full table-fixed border-separate border-spacing-0 text-[13px]">
        <colgroup>
          {columns.map((column) => (
            <col key={column.key} style={{ width: columnWidth(column) }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  "sticky top-0 z-[1] h-9 whitespace-nowrap border-b border-sz-n-200 bg-sz-n-50 px-2.5 text-[12px] font-medium text-sz-n-600 first:pl-5 last:pr-5",
                  column.align === "right" ? "text-right" : "text-left"
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const path = rowPath?.(row) ?? null;
            return (
              <tr
                key={rowKey(row)}
                tabIndex={path ? 0 : undefined}
                onClick={path ? () => navigate(path) : undefined}
                onKeyDown={
                  path
                    ? (event) => {
                        if (event.key === "Enter") navigate(path);
                      }
                    : undefined
                }
                className={cn(
                  isQuietRow?.(row) ? "text-sz-n-500" : "text-sz-n-900",
                  path && `cursor-pointer hover:bg-sz-n-50 ${FOCUS_RING_INSET}`
                )}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn(
                      "h-10 truncate border-b border-sz-n-100 px-2.5 tabular-nums first:pl-5 last:pr-5",
                      column.align === "right" && "text-right"
                    )}
                  >
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {(note || links.length > 0) && (
        <div className="flex h-10 shrink-0 items-center gap-4 px-5 text-[12px] text-sz-n-600">
          <span className="mr-auto">{note}</span>
          {links.map((link) => (
            <Link key={link.to} to={link.to} className={LINK_CLASS}>
              {link.label} ↗
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
