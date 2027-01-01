import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import { monthDayTime } from "@/features/contract/utils/datetime";
import { formatKRW } from "@/features/contract/utils/format";
import { count, type Detail } from "@/features/groupBuy/utils/view";
import { PRODUCT_INQUIRY_PATH } from "@/features/groupBuy/constants/params";
import { parseServerDateTime } from "@/common/utils/formatDate";
import dayjs from "dayjs";
import type { ReactNode } from "react";

type Sales = NonNullable<Detail["sales"]>;

function Figure(props: { label: string; children: string }) {
  return (
    <div className="py-6 text-[13px] leading-5 text-sz-n-600">
      {props.label}
      <b className="mt-0.5 block text-[24px] font-semibold leading-8 tabular-nums text-sz-n-900">
        {props.children}
      </b>
    </div>
  );
}

function Heading(props: { note?: ReactNode; children: ReactNode }) {
  return (
    <h3 className="flex justify-between border-t border-sz-n-200 pb-3 pt-5 text-[14px] font-semibold leading-5 text-sz-n-900">
      {props.children}
      {props.note && (
        <span className="text-[12px] font-normal text-sz-n-600">
          {props.note}
        </span>
      )}
    </h3>
  );
}

/** 막대 아래에 적는 날 — 시작일 · 일이 있던 날(굵은 이름) · 오늘 */
function axisEvents(detail: Detail): Record<string, string> {
  const day = (at: string) => parseServerDateTime(at).format("MM.DD");
  const { activeRequest, adminSuspension, post } = detail;
  return {
    ...(post.hidden && { [day(post.hidden.hiddenAt)]: "노출 중지" }),
    ...(adminSuspension && { [day(adminSuspension.noticedAt)]: "중단 예고" }),
    ...(activeRequest && {
      [day(activeRequest.requestedAt)]:
        activeRequest.type === "SUSPEND" ? "중단 요청" : "마감 요청",
    }),
  };
}

interface DailyOrders {
  /** 「08.04」 */
  date: string;
  count: number;
}

function DailyChart(props: { days: Array<DailyOrders>; detail: Detail }) {
  const { days, detail } = props;
  const max = Math.max(...days.map((day) => day.count), 1);
  const events = axisEvents(detail);
  const today = dayjs().format("MM.DD");

  return (
    <>
      <ol className="flex h-[168px] items-end gap-0.5 border-b border-sz-n-300">
        {days.map((day) => (
          <li
            key={day.date}
            tabIndex={0}
            aria-label={`${day.date} 주문 ${day.count}건`}
            className="group relative flex h-full flex-1 items-end justify-center outline-none"
          >
            <span
              className="block min-h-0.5 w-[70%] max-w-[34px] rounded-t-[4px] bg-sz-accent-500 group-hover:bg-sz-accent-600 group-focus-visible:bg-sz-accent-600"
              style={{ height: `${(day.count / max) * 85}%` }}
            />
            <span className="pointer-events-none absolute -top-1.5 left-1/2 z-[2] hidden -translate-x-1/2 whitespace-nowrap rounded-[5px] bg-sz-n-900 px-2 py-[3px] text-[12px] leading-[18px] text-white group-hover:block group-focus-visible:block">
              {day.date} · {day.count}건
            </span>
          </li>
        ))}
      </ol>
      <div
        aria-hidden
        className="flex h-[50px] gap-0.5 pt-1.5 text-[12px] leading-[18px] text-sz-n-600"
      >
        {days.map((day, index) => {
          const event = events[day.date];
          const isLast = index === days.length - 1;
          // 막대가 촘촘하면 바로 앞날의 이름과 겹치므로 마지막 날을 적지 않는다
          const isCrowded =
            isLast && days.length > 10 && !!events[days[index - 1].date];
          const isEdge = index === 0 || (isLast && !isCrowded);
          return (
            <div key={day.date} className="relative min-w-0 flex-1">
              {(isEdge || event) && (
                <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-center">
                  {day.date === today && !event ? "오늘" : day.date}
                  {event && (
                    <b className="block font-semibold text-sz-n-900">{event}</b>
                  )}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

const TH = "w-[104px] pb-2 text-right text-[12px] font-normal text-sz-n-600";
const TD = "border-t border-sz-n-100 py-2.5 text-right tabular-nums";

function ProductSales({ products }: Pick<Sales, "products">) {
  return (
    <table className="w-full border-collapse text-[13px] leading-5 text-sz-n-900">
      <thead>
        <tr>
          <th className="pb-2 text-left text-[12px] font-normal text-sz-n-600">
            상품
          </th>
          <th className={TH}>공구가</th>
          <th className={TH}>판매</th>
          <th className={TH}>준비 물량</th>
          <th className={TH}>판매 금액</th>
        </tr>
      </thead>
      <tbody>
        {products.map((product) => (
          <tr key={product.productId}>
            <td className="border-t border-sz-n-100 py-2.5">
              {product.productName}
            </td>
            <td className={TD}>{formatKRW(product.groupBuyPrice)}</td>
            <td className={TD}>{count(product.quantity)}개</td>
            <td className={TD}>
              {product.minQuantity === null
                ? "–"
                : `${count(product.minQuantity)}개`}
              {product.soldOut && (
                <small className="block text-[12px] leading-[18px] text-sz-n-600">
                  모두 팔림
                </small>
              )}
            </td>
            <td className={TD}>{formatKRW(product.amount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** 상세 왼쪽 「판매 현황」 */
export default function SalesBoard({ detail }: { detail: Detail }) {
  const { activeRequest, afterEnd, sales } = detail;
  if (!sales) {
    return (
      <p className="p-5 text-[13px] leading-5 text-sz-n-600">
        판매 현황을 불러오지 못했습니다.
      </p>
    );
  }
  const days = sales.dailyOrders.map(({ date, orderCount }) => ({
    date: dayjs(date).format("MM.DD"),
    count: orderCount,
  }));
  const left = afterEnd?.orderClosure?.unclosedCount;
  const basis = activeRequest?.decisionBasis;
  const isSuspend = activeRequest?.type === "SUSPEND";
  const inquiries = basis?.productInquiries;
  const restock = basis?.soldOutInquiriesSinceRequest ?? 0;
  const inquiryCount = isSuspend ? (inquiries?.count ?? 0) : restock;

  return (
    <div
      tabIndex={0}
      aria-label="판매 현황"
      className="min-h-0 flex-1 overflow-y-auto bg-white px-5 pb-7 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sz-accent-500"
    >
      <div className="grid grid-cols-[1.35fr_1fr_1fr_1fr]">
        <Figure label="판매 금액">{formatKRW(sales.amount)}</Figure>
        <Figure label="판매 수량">{`${count(sales.quantity)}개`}</Figure>
        <Figure label="주문">{`${count(sales.orderCount)}건`}</Figure>
        {sales.todayOrderCount !== null ? (
          <Figure label="오늘 주문">{`${count(sales.todayOrderCount)}건`}</Figure>
        ) : (
          <Figure label="남은 주문">
            {left === undefined ? "–" : left > 0 ? `${count(left)}건` : "없음"}
          </Figure>
        )}
      </div>

      {days.length > 0 && (
        <>
          <Heading
            note={`하루 최대 ${count(Math.max(...days.map((day) => day.count)))}건`}
          >
            날짜별 주문
          </Heading>
          <DailyChart days={days} detail={detail} />
        </>
      )}

      <Heading>상품별 판매</Heading>
      <ProductSales products={sales.products} />

      {inquiryCount > 0 && (
        <div className="mt-5">
          <Heading
            note={
              <PanelLink to={PRODUCT_INQUIRY_PATH} className="text-sz-n-600">
                모두 보기
              </PanelLink>
            }
          >
            요청 뒤 들어온 {isSuspend ? "상품 문의" : "재입고 문의"}{" "}
            {count(inquiryCount)}건
          </Heading>
          {isSuspend && (
            <ul className="text-[13px] leading-5 text-sz-n-900">
              {inquiries?.latest.map((inquiry) => (
                <li
                  key={inquiry.inquiryId}
                  className="flex justify-between gap-3 border-t border-sz-n-100 py-[7px] first:border-t-0"
                >
                  <span className="min-w-0 truncate">{inquiry.content}</span>
                  <span className="shrink-0 text-[12px] tabular-nums text-sz-n-600">
                    {monthDayTime(inquiry.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
