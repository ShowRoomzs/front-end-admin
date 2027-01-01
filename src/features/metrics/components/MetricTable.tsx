import {
  FOCUS_RING,
  FOCUS_RING_INSET,
} from "@/common/components/Panel/panelStyle";
import { TARGET_PATH } from "@/features/metrics/constants/metrics";
import type { MetricsTable } from "@/features/metrics/types";
import { formatCount, renameFee } from "@/features/metrics/utils/figures";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

/** 열이 다섯 개를 넘으면 숫자 열은 너비를 정해 이름에 자리를 준다 */
const COLUMN_WIDTH: Record<string, number> = {
  증감: 112,
  처리: 60,
  "평균 걸린 시간": 110,
  "기한 지나 처리": 110,
  주문: 62,
  "반품·교환": 82,
  비율: 64,
  공구: 56,
  거래액: 112,
  리워드: 96,
  "원고료(고정 지급)": 116,
  ROI: 66,
  "최소 물량": 80,
  "판매 수량": 80,
  달성률: 72,
  "판매 기간": 122,
  상태: 64,
};

const SUB_COLUMNS = ["브랜드 × 인플루언서", "판매 기간", "상태"];
const LATE_COLUMN = "기한 지나 처리";

/** 증감을 누를 때마다 — 많이 줄어든 순 · 많이 늘어난 순 · 원래 순 */
const NEXT_SORT = { 0: 1, 1: -1, [-1]: 0 } as const;

function deltaText(
  column: NonNullable<MetricsTable["deltaColumn"]>,
  delta: number | null
) {
  if (delta === null) return "—";
  if (!delta) return "변화 없음";
  const size = Math.abs(delta);
  const text =
    column.valueType === "RATE" ? size.toFixed(1) : formatCount(size);
  return `${delta > 0 ? "▲" : "▼"} ${text}${column.unit}`;
}

export default function MetricTable(props: {
  table: MetricsTable;
  isCompared: boolean;
}) {
  const { table, isCompared } = props;
  const { highlight, targetType } = table;
  const navigate = useNavigate();
  const [sort, setSort] = useState<0 | 1 | -1>(0);

  if (table.rows.length === 0) {
    return (
      <p className="flex h-[120px] items-center justify-center text-[14px] text-sz-n-600">
        이 기간에는 없습니다
      </p>
    );
  }

  const deltaColumn = isCompared ? table.deltaColumn : null;
  const columns = table.columns.map(renameFee);
  const headers = deltaColumn ? [...columns, deltaColumn.label] : columns;
  const rows =
    deltaColumn && sort
      ? [...table.rows].sort((a, b) => ((a.delta ?? 0) - (b.delta ?? 0)) * sort)
      : table.rows;
  // 입점 승인 표는 모두 글자다
  const isTextOnly = columns[0] === "승인일";
  const isText = (header: string, index: number) =>
    index === 0 || isTextOnly || SUB_COLUMNS.includes(header);

  return (
    <table className="w-full table-fixed border-collapse">
      <colgroup>
        {headers.map((header, index) => (
          <col
            key={header}
            style={
              index > 0 && headers.length > 4
                ? { width: COLUMN_WIDTH[header] }
                : undefined
            }
          />
        ))}
      </colgroup>
      <thead>
        <tr>
          {headers.map((header, index) => (
            <th
              key={header}
              className={`sticky top-0 h-9 border-b border-sz-n-200 bg-white p-0 pl-3 text-[12px] whitespace-nowrap first:pl-0 ${
                isText(header, index) ? "text-left" : "text-right"
              } ${index === highlight ? "font-semibold text-sz-n-900" : "font-medium text-sz-n-600"}`}
            >
              {deltaColumn && index === columns.length ? (
                <button
                  type="button"
                  aria-label={`${header} 순으로`}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-[4px] hover:text-sz-n-900 ${FOCUS_RING}`}
                  onClick={() => setSort(NEXT_SORT[sort])}
                >
                  {header}
                  <svg
                    viewBox="0 0 10 12"
                    aria-hidden="true"
                    className="h-[11px] w-[9px] fill-sz-n-300"
                  >
                    <path
                      d="M5 1L2 4.5h6z"
                      className={sort < 0 ? "fill-sz-accent-600" : ""}
                    />
                    <path
                      d="M5 11L2 7.5h6z"
                      className={sort > 0 ? "fill-sz-accent-600" : ""}
                    />
                  </svg>
                </button>
              ) : (
                header
              )}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, rowIndex) => {
          const { targetId } = row;
          const open =
            targetType && targetId !== null
              ? () => navigate(`${TARGET_PATH[targetType]}/${targetId}`)
              : undefined;
          return (
            <tr
              key={targetId ?? `${row.cells[0]}-${rowIndex}`}
              tabIndex={open && 0}
              className={
                open && `cursor-pointer hover:bg-sz-n-50 ${FOCUS_RING_INSET}`
              }
              onClick={open}
              onKeyDown={(event) => event.key === "Enter" && open?.()}
            >
              {headers.map((header, index) => {
                const isDelta = index === columns.length;
                const text =
                  isDelta && deltaColumn
                    ? deltaText(deltaColumn, row.delta)
                    : row.cells[index];
                let tone = "text-[14px] text-sz-n-900";
                if (header === LATE_COLUMN && text !== "없음") {
                  tone = "text-[14px] font-semibold text-sz-danger-text";
                } else if (index === highlight) {
                  tone = "text-[14px] font-semibold text-sz-n-900";
                } else if (isDelta || SUB_COLUMNS.includes(header)) {
                  tone = "text-[13px] text-sz-n-600";
                }
                return (
                  <td
                    key={header}
                    title={isText(header, index) ? text : undefined}
                    className={`h-10 truncate border-b border-sz-n-100 p-0 pl-3 tabular-nums first:pl-0 ${
                      isText(header, index) ? "text-left" : "text-right"
                    } ${tone}`}
                  >
                    {text}
                  </td>
                );
              })}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
