import {
  LINK_CLASS,
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import {
  FILTER_CONTROL,
  POPOVER,
} from "@/features/order/components/shared/filterStyle";
import {
  FilterChip,
  FilterRow,
  FilterSelect,
} from "@/features/order/components/shared/FilterParts";
import { FilterCombobox } from "@/features/order/components/shared/FilterCombobox";
import {
  ORDER_PAYMENT_METHODS,
  ORDER_PERIODS,
  TAB_ONLY_OPTIONS,
} from "@/features/order/constants/params";
import { useDismiss } from "@/features/order/hooks/useDismiss";
import {
  useGetOrderBrandOptions,
  useGetOrderCreatorOptions,
  useGetOrderGroupBuyOptions,
  useGetOrderList,
} from "@/features/order/hooks/useOrderQueries";
import type { OrderListParams, OrderListState } from "@/features/order/types";
import { toListQuery } from "@/features/order/utils/params";
import { cn } from "@/lib/utils";
import { useState } from "react";

type Draft = Pick<OrderListState, "creatorId" | "paymentMethod" | "only">;
type ChangeParams = (patch: Partial<OrderListParams>) => void;

const EMPTY_DRAFT: Draft = { creatorId: "", paymentMethod: "", only: "" };
const DATE_CLASS =
  "h-8 rounded-[6px] border border-sz-n-300 px-2 text-[13px] tabular-nums outline-none focus:border-sz-accent-500";

/** 하나만 고르는 버튼 묶음 — 다시 누르면 풀린다 */
function ChoiceRow<T extends string>(props: {
  label: string;
  value: T | "";
  options: Array<{ value: T; label: string }>;
  onChange: (value: T | "") => void;
}) {
  const { label, value, options, onChange } = props;
  return (
    <div>
      <p className="mb-1.5 text-[12px] font-medium text-sz-n-600">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {[{ value: "" as const, label: "전체" }, ...options].map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className={cn(
              FILTER_CONTROL,
              "px-3",
              option.value === value &&
                "border-sz-accent-500 bg-sz-accent-50 font-semibold text-sz-accent-600 hover:border-sz-accent-500"
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** 상세 조건 창 — 고를 때마다 버튼의 건수가 바뀌고, 버튼을 눌러야 적용된다 */
function ConditionPopover(props: {
  state: OrderListState;
  onApply: (draft: Draft) => void;
}) {
  const { state, onApply } = props;
  const [draft, setDraft] = useState<Draft>({
    creatorId: state.creatorId,
    paymentMethod: state.paymentMethod,
    only: state.only,
  });
  const { data: creators } = useGetOrderCreatorOptions(true);
  const { data: counted, isFetching } = useGetOrderList(
    toListQuery({ ...state, ...draft, page: 1, size: 1 })
  );
  const only = TAB_ONLY_OPTIONS[state.tab];
  const change = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });

  return (
    <div className={cn(POPOVER, "left-0 w-[360px]")}>
      <div className="grid gap-4 p-4">
        {only && (
          <ChoiceRow
            label={only.label}
            value={draft.only}
            options={only.options}
            onChange={(value) => change({ only: value })}
          />
        )}
        {state.tab === "CANCEL" && (
          <div>
            <p className="mb-1.5 text-[12px] font-medium text-sz-n-600">
              취소 종류
            </p>
            <p className="text-[13px] text-sz-n-500">준비 중입니다</p>
          </div>
        )}
        <div>
          <p className="mb-1.5 text-[12px] font-medium text-sz-n-600">
            인플루언서
          </p>
          <FilterCombobox
            noun="인플루언서"
            width={326}
            value={draft.creatorId}
            options={creators ?? []}
            onChange={(creatorId) => change({ creatorId })}
          />
        </div>
        <ChoiceRow
          label="결제수단"
          value={draft.paymentMethod}
          options={ORDER_PAYMENT_METHODS}
          onChange={(paymentMethod) => change({ paymentMethod })}
        />
      </div>
      <div className="flex justify-end gap-2 border-t border-sz-n-200 px-4 py-3">
        <button
          type="button"
          className={PANEL_BTN}
          onClick={() => setDraft(EMPTY_DRAFT)}
        >
          초기화
        </button>
        <button
          type="button"
          className={cn(PANEL_BTN_PRIMARY, "min-w-[132px]")}
          onClick={() => onApply(draft)}
        >
          {/* 발송 기한 지남은 서버가 세어 주지 않는다 */}
          {isFetching || !counted || draft.only === "SHIP_OVERDUE"
            ? "주문 보기"
            : `주문 ${counted.pageInfo.totalResults.toLocaleString()}건 보기`}
        </button>
      </div>
    </div>
  );
}

/** 결제일 · 브랜드 · 공구 · [상세 조건] — 바꾸면 바로 적용된다. 배송 이상은 결제일과 상관없이 전부라 결제일이 없다 */
export function OrderFilterBar(props: {
  state: OrderListState;
  onChange: ChangeParams;
}) {
  const { state, onChange } = props;
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useDismiss<HTMLDivElement>(isOpen, () => setIsOpen(false));
  const { data: brands } = useGetOrderBrandOptions(true);
  const { data: groupBuys } = useGetOrderGroupBuyOptions(state.marketId);
  const count = [state.creatorId, state.paymentMethod, state.only].filter(
    Boolean
  ).length;
  const hasCondition = count > 0 || !!state.marketId || !!state.userId;

  return (
    <FilterRow>
      {state.tab !== "ISSUE" && state.tab !== "TASK" && (
        <>
          <FilterSelect
            ariaLabel="결제일"
            value={state.period}
            options={ORDER_PERIODS}
            onChange={(period) => onChange({ period })}
          />
          {state.period === "CUSTOM" && (
            <span className="flex items-center gap-1.5 text-[13px]">
              <input
                type="date"
                aria-label="결제일 시작"
                className={DATE_CLASS}
                value={state.from}
                max={state.to || undefined}
                onChange={(event) => onChange({ from: event.target.value })}
              />
              ~
              <input
                type="date"
                aria-label="결제일 끝"
                className={DATE_CLASS}
                value={state.to}
                min={state.from || undefined}
                onChange={(event) => onChange({ to: event.target.value })}
              />
            </span>
          )}
        </>
      )}
      <FilterCombobox
        noun="브랜드"
        width={128}
        value={state.marketId}
        options={brands ?? []}
        onChange={(marketId) => onChange({ marketId, groupBuyId: "" })}
      />
      <FilterCombobox
        noun="공구"
        width={190}
        value={state.groupBuyId}
        options={(groupBuys ?? []).map(({ id, title }) => ({
          id,
          name: title,
        }))}
        disabled={!state.marketId}
        title={state.marketId ? undefined : "브랜드를 먼저 고릅니다"}
        onChange={(groupBuyId) => onChange({ groupBuyId })}
      />
      <div ref={rootRef} className="relative">
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className={cn(FILTER_CONTROL, "gap-2 px-3 font-medium")}
        >
          상세 조건
          {count > 0 && (
            <b className="font-semibold text-sz-accent-600">{count}</b>
          )}
        </button>
        {isOpen && (
          <ConditionPopover
            state={state}
            onApply={(draft) => {
              setIsOpen(false);
              onChange({ ...draft, cancelRequested: "" });
            }}
          />
        )}
      </div>
      {hasCondition && (
        <button
          type="button"
          className={cn(LINK_CLASS, "ml-1.5 text-[13px]")}
          onClick={() =>
            onChange({
              ...EMPTY_DRAFT,
              marketId: "",
              groupBuyId: "",
              userId: "",
              cancelRequested: "",
              // 조건을 지워도 보던 칸과 결제일에 머문다
              tab: state.tab,
              period: state.period,
            })
          }
        >
          조건 지우기
        </button>
      )}
    </FilterRow>
  );
}

/** 적용한 상세 조건 — ×로 하나씩 지운다. 오른쪽은 이 목록의 건수 */
export function OrderFilterChips(props: {
  state: OrderListState;
  total: number | undefined;
  /** 소비자 상세에서 왔을 때의 이름 */
  consumerName: string | undefined;
  onChange: ChangeParams;
}) {
  const { state, total, consumerName, onChange } = props;
  const { data: creators } = useGetOrderCreatorOptions(!!state.creatorId);
  const only = TAB_ONLY_OPTIONS[state.tab];
  const onlyOption = only?.options.find((item) => item.value === state.only);
  const keep = { tab: state.tab, period: state.period };

  const chips = [
    state.userId && {
      label: "소비자",
      value: consumerName ?? `#${state.userId}`,
      patch: { ...keep, userId: "" },
    },
    onlyOption && {
      label: only?.label ?? "",
      value: onlyOption.label,
      patch: { ...keep, only: "", cancelRequested: "" },
    },
    state.creatorId && {
      label: "인플루언서",
      value:
        creators?.find((item) => item.id === state.creatorId)?.name ??
        `#${state.creatorId}`,
      patch: { creatorId: "" },
    },
    state.paymentMethod && {
      label: "결제수단",
      value:
        ORDER_PAYMENT_METHODS.find((item) => item.value === state.paymentMethod)
          ?.label ?? "",
      patch: { paymentMethod: "" },
    },
  ].filter((chip) => !!chip);
  if (chips.length === 0) return null;

  return (
    <div className="flex min-h-11 shrink-0 flex-wrap items-center gap-1.5 border-b border-sz-n-200 px-5 py-1.5">
      {chips.map((chip) => (
        <FilterChip
          key={chip.label}
          label={chip.label}
          value={chip.value}
          onRemove={() => onChange(chip.patch)}
        />
      ))}
      <span className="ml-auto text-[13px] text-sz-n-600">
        <b className="font-semibold tabular-nums text-sz-n-900">
          {total?.toLocaleString() ?? "–"}
        </b>
        건
      </span>
    </div>
  );
}
