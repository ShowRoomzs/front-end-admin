import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import { formatKRW } from "@/features/contract/utils/format";
import {
  getDailyOrders,
  type DailyOrders,
} from "@/features/groupBuy/services/salesTrendService";
import {
  count,
  isSelling,
  orderCount,
  salesAmount,
  soldQuantity,
  type Detail,
} from "@/features/groupBuy/utils/view";
import { PRODUCT_INQUIRY_PATH } from "@/features/groupBuy/constants/params";
import { parseServerDateTime } from "@/common/utils/formatDate";
import dayjs from "dayjs";
import type { ReactNode } from "react";

const NOT_READY = "준비 중";

function Figure(props: { label: string; children: string }) {
  const isNotReady = props.children === NOT_READY;
  return (
    <div className="py-6 text-[13px] leading-5 text-sz-n-600">
      {props.label}
      <b
        className={`mt-0.5 block text-[24px] font-semibold leading-8 tabular-nums ${isNotReady ? "text-sz-n-500" : "text-sz-n-900"}`}
      >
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
              style={{ height: `${(day.count / max) * 100}%` }}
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
          const isEdge = index === 0 || index === days.length - 1;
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

function ProductSales({ detail }: { detail: Detail }) {
  const { items, sales, activeRequest } = detail;
  const basis = activeRequest?.decisionBasis;
  const isOnlyItem = items.length === 1;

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
        {items.map((item, index) => {
          const sold =
            sales &&
            (sales.itemQuantities.find(
              ({ productId }) => productId === item.productId
            )?.quantity ??
              0);
          // 조기 마감 요청에서만 실제 재고를 더한 물량이 온다. 상품별로는 나뉘지 않아 하나일 때만 쓴다
          const prepared =
            (isOnlyItem ? basis?.preparedQuantity : null) ?? item.minQuantity;
          return (
            <tr key={item.productId ?? index}>
              <td className="border-t border-sz-n-100 py-2.5">
                {item.productName}
              </td>
              <td className={TD}>{formatKRW(item.groupBuyPrice)}</td>
              <td className={TD}>
                {sold === null ? NOT_READY : `${count(sold)}개`}
              </td>
              <td className={TD}>
                {prepared === null ? "–" : `${count(prepared)}개`}
                {isOnlyItem && (basis?.sellThroughRate ?? 0) >= 100 && (
                  <small className="block text-[12px] leading-[18px] text-sz-n-600">
                    모두 팔림
                  </small>
                )}
              </td>
              <td className={TD}>
                {isOnlyItem && salesAmount(detail) !== null
                  ? formatKRW(salesAmount(detail))
                  : NOT_READY}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/**
 * 상세 왼쪽 「판매 현황」. 날짜별 주문 · 오늘 주문 · 상품별 금액과 끝난 공구의 판매 수량은
 * 서버에 없어(AG-28) 「준비 중」으로 둔다.
 */
export default function SalesBoard({ detail }: { detail: Detail }) {
  const { activeRequest, afterEnd } = detail;
  const amount = salesAmount(detail);
  const sold = soldQuantity(detail);
  const orders = orderCount(detail);
  const days = getDailyOrders(detail, orders);
  const isOn = isSelling(detail);
  const left = afterEnd?.orderClosure?.unclosedCount;
  const basis = activeRequest?.decisionBasis;
  const inquiries =
    activeRequest?.type === "SUSPEND"
      ? (basis?.inquiries?.total ?? 0)
      : (basis?.soldOutInquiriesSinceRequest ?? 0);

  return (
    <div
      tabIndex={0}
      aria-label="판매 현황"
      className="min-h-0 flex-1 overflow-y-auto bg-white px-5 pb-7 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sz-accent-500"
    >
      <div className="grid grid-cols-[1.35fr_1fr_1fr_1fr]">
        <Figure label="판매 금액">
          {amount === null ? NOT_READY : formatKRW(amount)}
        </Figure>
        <Figure label="판매 수량">
          {sold === null ? NOT_READY : `${count(sold)}개`}
        </Figure>
        <Figure label="주문">
          {orders === null ? NOT_READY : `${count(orders)}건`}
        </Figure>
        {isOn ? (
          <Figure label="오늘 주문">
            {days ? `${count(days[days.length - 1].count)}건` : NOT_READY}
          </Figure>
        ) : (
          <Figure label="남은 주문">
            {left === undefined
              ? NOT_READY
              : left > 0
                ? `${count(left)}건`
                : "없음"}
          </Figure>
        )}
      </div>

      <Heading
        note={
          days &&
          `하루 최대 ${count(Math.max(...days.map((day) => day.count)))}건`
        }
      >
        날짜별 주문
      </Heading>
      {days ? (
        <DailyChart days={days} detail={detail} />
      ) : (
        <p className="pb-5 text-[13px] leading-5 text-sz-n-600">
          날짜별 주문은 준비 중입니다.
        </p>
      )}

      <Heading
        note={
          basis?.preparedQuantity != null &&
          basis.quantityNow !== null &&
          `전체 ${count(basis.quantityNow)} / ${count(basis.preparedQuantity)}개`
        }
      >
        상품별 판매
      </Heading>
      <ProductSales detail={detail} />

      {activeRequest && inquiries > 0 && (
        <div className="mt-5">
          <Heading
            note={
              <PanelLink to={PRODUCT_INQUIRY_PATH}>상품 문의 보기</PanelLink>
            }
          >
            요청 뒤 들어온{" "}
            {activeRequest.type === "SUSPEND" ? "문의" : "재입고 문의"}{" "}
            {count(inquiries)}건
          </Heading>
        </div>
      )}
    </div>
  );
}
