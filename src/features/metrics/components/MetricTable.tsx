import { SERVER_TOP_LIMIT } from "@/features/metrics/constants/metrics";
import type { BreakdownSource } from "@/features/metrics/constants/metrics";
import type { MetricsBreakdown } from "@/features/metrics/types";

/** 열 제목이 금액이라 단위는 적지 않고, 네 자리부터 쉼표를 찍는다 */
function cellText(value: string, header: string) {
  if (header === "거래액") return value.replace(/원$/, "");
  if (header === "기한 지나 처리") {
    if (value === "0") return "없음";
    return /^\d+$/.test(value) ? `${value}건` : value;
  }
  if (header.endsWith("공구") && /^\d+$/.test(value)) return `${value}건`;
  return /^\d+$/.test(value) ? Number(value).toLocaleString("ko-KR") : value;
}

export default function MetricTable(props: {
  source: BreakdownSource;
  breakdown: MetricsBreakdown;
}) {
  const { source, breakdown } = props;
  const { columns, boldIndex, requiredSource } = source;
  const rows = breakdown.rows.filter(
    (row) => requiredSource === undefined || row[requiredSource] !== "—"
  );

  if (rows.length === 0) {
    return (
      <p className="flex h-[120px] items-center justify-center text-[14px] text-sz-n-600">
        {source.topBy && breakdown.rows.length >= SERVER_TOP_LIMIT
          ? `${source.topBy} 상위 ${SERVER_TOP_LIMIT}개 가운데는 없습니다`
          : "이 기간에는 없습니다"}
      </p>
    );
  }

  return (
    <table className="w-full table-fixed border-collapse">
      <colgroup>
        {columns.map((column) => (
          <col
            key={column.header}
            style={column.width ? { width: column.width } : undefined}
          />
        ))}
      </colgroup>
      <thead>
        <tr>
          {columns.map((column, index) => (
            <th
              key={column.header}
              className={`sticky top-0 h-9 border-b border-sz-n-200 bg-white p-0 pl-3 text-[12px] whitespace-nowrap first:pl-0 ${
                column.isText ? "text-left" : "text-right"
              } ${index === boldIndex ? "font-semibold text-sz-n-900" : "font-medium text-sz-n-600"}`}
            >
              {column.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, rowIndex) => (
          <tr key={`${row[0]}-${rowIndex}`}>
            {columns.map((column, index) => {
              const text = cellText(row[column.source] ?? "—", column.header);
              const isLate =
                column.header === "기한 지나 처리" && text.endsWith("건");
              let tone = "text-sz-n-900";
              if (isLate) tone = "font-semibold text-sz-danger-text";
              else if (index === boldIndex)
                tone = "font-semibold text-sz-n-900";
              else if (column.isText && index > 0) {
                tone = "text-[13px] text-sz-n-600";
              }
              return (
                <td
                  key={column.header}
                  title={column.isText ? text : undefined}
                  className={`h-10 truncate border-b border-sz-n-100 p-0 pl-3 text-[14px] tabular-nums first:pl-0 ${
                    column.isText ? "text-left" : "text-right"
                  } ${tone}`}
                >
                  {text}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
