import {
  FOCUS_RING_INSET,
  PANEL_BTN,
} from "@/common/components/Panel/panelStyle";
import { POPOVER } from "@/features/order/components/shared/filterStyle";
import { orderDetailPath } from "@/features/order/constants/params";
import { ORDER_QUERY_KEYS } from "@/features/order/constants/queryKeys";
import { useDismiss } from "@/features/order/hooks/useDismiss";
import type {
  AdminOrderGroupSummary,
  AdminOrderListItem,
} from "@/features/order/types";
import { readRecentOrders } from "@/features/order/utils/recentOrders";
import {
  MIN_KEYWORD_LENGTH,
  searchOrders,
} from "@/features/order/utils/searchOrders";
import { cn } from "@/lib/utils";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const DEBOUNCE_MS = 300;
const PREVIEW_COUNT = 6;

const joinGroups = (
  order: AdminOrderListItem,
  pick: (group: AdminOrderGroupSummary) => string | null
) => [...new Set(order.groups.map(pick).filter(Boolean))].join(" · ");

/** 맞는 글자를 파랑으로 짚는다 */
function Highlighted({ text, word }: { text: string; word: string }) {
  const index = text.toLowerCase().indexOf(word.toLowerCase());
  if (!word || index < 0) return text;
  const end = index + word.length;
  return (
    <>
      {text.slice(0, index)}
      <b className="font-semibold text-sz-accent-600">
        {text.slice(index, end)}
      </b>
      {text.slice(end)}
    </>
  );
}

/** 주문번호 · 받는 사람 · 공구 · 상태. 최근 본 주문은 번호가 먼저 나오고 나머지는 찾은 뒤 채운다 */
function OrderLine(props: {
  orderNumber: string;
  order: AdminOrderListItem | null | undefined;
  word?: string;
}) {
  const { orderNumber, order, word = "" } = props;
  return (
    <>
      <b className="w-[170px] shrink-0 truncate font-semibold">
        <Highlighted text={orderNumber} word={word} />
      </b>
      {order && (
        <>
          <span className="w-[72px] shrink-0 truncate">
            <Highlighted text={order.recipientName} word={word} />
          </span>
          <span className="min-w-0 flex-1 truncate">
            {joinGroups(order, (group) => group.groupBuyTitle)}
          </span>
          <span className="shrink-0 text-[12px] text-sz-n-600">
            {joinGroups(order, (group) => group.statusLabel)}
          </span>
        </>
      )}
    </>
  );
}

function ResultButton(props: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      className={cn(
        "flex min-h-10 w-full cursor-pointer items-center gap-3 px-4 text-left text-[13px] hover:bg-sz-n-50",
        FOCUS_RING_INSET
      )}
    >
      {props.children}
    </button>
  );
}

/**
 * 주문 검색 — 칸을 누르면 최근 본 주문, 두 글자부터 맞는 주문 6건을 바로 보여 준다.
 * Enter는 전체 결과. 주문번호를 끝까지 적었으면 바로 상세를 연다.
 */
export function OrderSearch(props: {
  keyword: string;
  onSearch: (keyword: string) => void;
}) {
  const { keyword, onSearch } = props;
  const navigate = useNavigate();
  const { search } = useLocation();
  const [value, setValue] = useState(keyword);
  const [typed, setTyped] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useDismiss<HTMLFormElement>(isOpen, () => setIsOpen(false));

  const word = value.trim();
  useEffect(() => {
    const timer = window.setTimeout(() => setTyped(word), DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [word]);
  const canPreview = isOpen && typed.length >= MIN_KEYWORD_LENGTH;
  const { data: preview } = useQuery({
    queryKey: [ORDER_QUERY_KEYS.LIST, "preview", typed],
    queryFn: () => searchOrders(typed, 1, PREVIEW_COUNT),
    enabled: canPreview,
    staleTime: 10_000,
  });
  // 브라우저에는 번호만 두고, 칸을 열었을 때 번호로 찾아 나머지를 채운다
  const recent = isOpen && word === "" ? readRecentOrders() : [];
  const recentQueries = useQueries({
    queries: recent.map(({ orderId, orderNumber }) => ({
      queryKey: [ORDER_QUERY_KEYS.LIST, "recent", orderNumber],
      queryFn: async () => {
        const found = await searchOrders(orderNumber, 1, PREVIEW_COUNT);
        return found.content.find((row) => row.orderId === orderId) ?? null;
      },
      staleTime: 10_000,
    })),
  });

  const openOrder = (orderId: number) => {
    setIsOpen(false);
    navigate(orderDetailPath(orderId), { state: { listSearch: search } });
  };

  const handleSubmit = async () => {
    setIsOpen(false);
    // 주문번호로 볼 수 있는 글자일 때만 한 번 더 확인한다
    if (/\d{4,}/.test(word)) {
      const found = await searchOrders(word, 1, PREVIEW_COUNT).catch(
        () => null
      );
      const exact = found?.content.find(
        (order) => order.orderNumber.toLowerCase() === word.toLowerCase()
      );
      if (exact) {
        openOrder(exact.orderId);
        return;
      }
    }
    onSearch(word);
  };

  return (
    <form
      ref={rootRef}
      role="search"
      className="relative flex items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit();
      }}
    >
      <input
        aria-label="주문 검색"
        autoComplete="off"
        placeholder="주문번호 · 받는 사람 · 연락처 뒤 4자리 · 송장번호 · PG 거래번호"
        value={value}
        onFocus={() => setIsOpen(true)}
        onClick={() => setIsOpen(true)}
        onChange={(event) => {
          setValue(event.target.value);
          setIsOpen(true);
          if (event.target.value === "" && keyword) onSearch("");
        }}
        className="h-[34px] w-[360px] max-w-[40vw] rounded-[6px] border border-sz-n-300 bg-white px-2.5 text-[13px] text-sz-n-900 outline-none placeholder:text-sz-n-500 focus:border-sz-accent-500"
      />
      <button type="submit" className={PANEL_BTN}>
        검색
      </button>

      {isOpen && word === "" && recent.length > 0 && (
        <div className={cn(POPOVER, "right-0 w-[640px] max-w-[80vw] py-2")}>
          <p className="px-4 py-1 text-[12px] text-sz-n-600">최근 본 주문</p>
          {recent.map(({ orderId, orderNumber }, index) => (
            <ResultButton key={orderId} onClick={() => openOrder(orderId)}>
              <OrderLine
                orderNumber={orderNumber}
                order={recentQueries[index]?.data}
              />
            </ResultButton>
          ))}
        </div>
      )}
      {canPreview && word === typed && preview && (
        <div className={cn(POPOVER, "right-0 w-[640px] max-w-[80vw] py-2")}>
          {preview.content.map((order) => (
            <ResultButton
              key={order.orderId}
              onClick={() => openOrder(order.orderId)}
            >
              <OrderLine
                orderNumber={order.orderNumber}
                order={order}
                word={typed}
              />
            </ResultButton>
          ))}
          {preview.pageInfo.totalResults > 0 ? (
            <div className="mt-1 border-t border-sz-n-200 pt-1">
              <ResultButton
                onClick={() => {
                  setIsOpen(false);
                  onSearch(word);
                }}
              >
                <span className="text-sz-accent-600">
                  「{typed}」 검색 결과{" "}
                  {preview.pageInfo.totalResults.toLocaleString()}건 모두 보기
                </span>
              </ResultButton>
            </div>
          ) : (
            <p className="px-4 py-2 text-[13px] text-sz-n-600">
              맞는 주문이 없습니다
            </p>
          )}
        </div>
      )}
    </form>
  );
}
