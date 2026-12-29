import { parseServerDateTime } from "@/common/utils/formatDate";
import type { AdminGroupBuyListItem } from "@/features/groupBuy/types";
import { HOME_CARD, HOME_FOCUS } from "@/features/home/constants/labels";
import type { OnSaleCounts } from "@/features/home/types";
import { formatNumber } from "@/features/home/utils/format";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";

const COLUMNS =
  "grid grid-cols-[minmax(0,1.3fr)_minmax(0,1.2fr)_minmax(0,1.3fr)_80px] items-center gap-8 px-4 text-[12px]";
/** 판매 숫자가 없을 때 — 공구와 기간만 */
const COLUMNS_SHORT = "grid grid-cols-2 items-center gap-8 px-4 text-[12px]";

function Bar(props: { ratio: number; text: string; barClass: string }) {
  const { ratio, text, barClass } = props;
  const width = `${Math.min(1, Math.max(0, ratio)) * 100}%`;
  return (
    <div className="flex items-center gap-2 tabular-nums">
      <div className="h-1.5 flex-1 overflow-hidden rounded-[3px] bg-sz-n-200">
        <div
          className={cn("h-full rounded-[3px]", barClass)}
          style={{ width }}
        />
      </div>
      <span className="min-w-[62px] text-right whitespace-nowrap text-sz-n-700">
        {text}
      </span>
    </div>
  );
}

function remainText(endAt: string, asOf: string) {
  const days = parseServerDateTime(endAt)
    .startOf("day")
    .diff(parseServerDateTime(asOf).startOf("day"), "day");
  return days <= 0 ? "오늘 종료" : `${days}일 남음`;
}

/** 판매 중인 공구(시안 `.gt2`) — 끝나는 날이 가까운 순 5건 */
export function OnSaleTable(props: {
  items: Array<AdminGroupBuyListItem>;
  /** 판매 수량 · 최소 준비 물량 · 오늘 주문(AI-21). null이면 두 칸을 빼고 그린다 */
  countsOf: ((index: number) => OnSaleCounts) | null;
  asOf: string;
}) {
  const { items, countsOf, asOf } = props;
  const columns = countsOf ? COLUMNS : COLUMNS_SHORT;
  const now = parseServerDateTime(asOf);
  return (
    <div className={HOME_CARD}>
      <div className={cn(columns, "h-[34px] bg-sz-n-100 text-sz-n-600")}>
        <span>공구</span>
        <span>판매 기간</span>
        {countsOf && (
          <>
            <span>판매 수량 / 최소 준비 물량</span>
            <span className="text-right">오늘 주문</span>
          </>
        )}
      </div>
      {items.map((item, index) => {
        const start = parseServerDateTime(item.startAt);
        const end = parseServerDateTime(item.endAt);
        const total = end.diff(start);
        const isLastDay = end.isSame(now, "day");
        const counts = countsOf?.(index);
        return (
          <Link
            key={item.groupBuyId}
            to={`/group-buy/${item.groupBuyId}`}
            className={cn(
              columns,
              "h-[46px] border-t border-sz-n-100 hover:bg-sz-n-50",
              HOME_FOCUS
            )}
          >
            <div className="min-w-0">
              <p className="truncate text-[13px] leading-[1.35] font-semibold text-sz-n-900">
                {item.title}
              </p>
              <p className="truncate leading-[1.35] text-sz-n-600">
                {item.brandName} × {item.creatorName}
              </p>
            </div>
            <Bar
              ratio={isLastDay || total <= 0 ? 1 : now.diff(start) / total}
              text={remainText(item.endAt, asOf)}
              barClass="bg-sz-n-500"
            />
            {counts && (
              <>
                <Bar
                  ratio={counts.soldQuantity / Math.max(1, counts.minQuantity)}
                  text={`${formatNumber(counts.soldQuantity)} / ${formatNumber(counts.minQuantity)}`}
                  barClass="bg-sz-accent-500"
                />
                <span className="text-right font-semibold tabular-nums text-sz-n-900">
                  {formatNumber(counts.todayOrders)}건
                </span>
              </>
            )}
          </Link>
        );
      })}
    </div>
  );
}
