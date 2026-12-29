import { parseServerDateTime } from "@/common/utils/formatDate";
import {
  IntegrationBanner,
  IntegrationLine,
} from "@/features/home/components/IntegrationStatus";
import { OnSaleTable } from "@/features/home/components/OnSaleSection";
import { SalesSection } from "@/features/home/components/SalesSection";
import { ScheduleSection } from "@/features/home/components/ScheduleSection";
import { TodoBoard } from "@/features/home/components/TodoBoard";
import { HOME_CARD } from "@/features/home/constants/labels";
import {
  useGetAdminHome,
  useGetOnSaleGroupBuys,
} from "@/features/home/hooks/useAdminHome";
import {
  getHomeSalesMock,
  getOnSaleCountsMock,
} from "@/features/home/mocks/homeMock";
import type { AdminHome as AdminHomeData } from "@/features/home/types";
import {
  dayTitle,
  formatNumber,
  serverClock,
} from "@/features/home/utils/format";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

/** 구역 제목(시안 `.sec`) — 「할 일 55」 */
function SectionTitle(props: {
  title: string;
  count?: number;
  children?: ReactNode;
}) {
  const { title, count, children } = props;
  return (
    <div className="mb-2 flex items-baseline gap-2 text-[15px] font-semibold text-sz-n-900">
      <h2>{title}</h2>
      {count !== undefined && <span className="tabular-nums">{count}</span>}
      {children && (
        <div className="ml-auto text-[12px] font-normal text-sz-n-600">
          {children}
        </div>
      )}
    </div>
  );
}

function RetryBox(props: { text: string; onRetry: () => void }) {
  return (
    <div
      className={cn(
        HOME_CARD,
        "flex flex-col items-center gap-3 py-10 text-[13px] text-sz-n-600"
      )}
    >
      {props.text}
      <button
        type="button"
        onClick={props.onRetry}
        className="h-8 cursor-pointer rounded-[6px] border border-sz-n-300 bg-white px-3.5 text-[12px] font-medium text-sz-n-900 hover:bg-sz-n-100"
      >
        다시 시도
      </button>
    </div>
  );
}

function OnSale(props: { home: AdminHomeData }) {
  const { home } = props;
  const { data, isError, refetch } = useGetOnSaleGroupBuys();
  const items = data?.content ?? [];
  const total = data?.pageInfo.totalResults;
  const todayOrders = home.metricsToday.items.find(
    (item) => item.key === "ORDERS"
  )?.today;

  return (
    <>
      <SectionTitle title="판매 중인 공구" count={total}>
        {todayOrders !== undefined &&
          `오늘 주문 ${formatNumber(todayOrders)}건`}
        {total !== undefined && total > items.length && (
          <Link
            to="/group-buy?tab=IN_PROGRESS"
            className="ml-3 font-medium text-sz-accent-600 hover:underline"
          >
            전체 보기
          </Link>
        )}
      </SectionTitle>
      {isError && !data ? (
        <RetryBox
          text="판매 중인 공구를 불러오지 못했습니다."
          onRetry={() => refetch()}
        />
      ) : items.length > 0 ? (
        <>
          <OnSaleTable
            items={items}
            countsOf={getOnSaleCountsMock}
            asOf={home.asOf}
          />
          {!getOnSaleCountsMock && (
            <p className="mt-2 text-[12px] text-sz-n-600">
              공구별 판매 수량과 오늘 주문은 준비 중입니다.
            </p>
          )}
        </>
      ) : (
        <div className={cn(HOME_CARD, "px-4 py-6 text-[13px] text-sz-n-600")}>
          {data ? "판매 중인 공구가 없습니다" : "불러오는 중"}
        </div>
      )}
    </>
  );
}

/**
 * 어드민 홈(ui-admin-00-home rev.8) — 질문 순서가 화면 순서다: 고장 난 연동 → 지금 할 일 → 얼마나 팔리나
 * → 언제 무슨 일이 있나 → 지금 파는 공구. 홈에서 바로 처리하지 않고 해당 화면으로 보낸다.
 * 할 일 합계는 서버가 왼쪽 메뉴 숫자와 같은 계산으로 낸다. h1을 직접 그린다(MainLayout SELF_TITLED_PATHS에 "/").
 */
export default function AdminHome() {
  const { data: home, isError, refetch } = useGetAdminHome();

  if (!home) {
    return isError ? (
      <RetryBox
        text="홈을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."
        onRetry={() => refetch()}
      />
    ) : (
      <p className="text-[13px] text-sz-n-600">불러오는 중</p>
    );
  }

  const now = parseServerDateTime(home.asOf);
  const paidToday =
    home.metricsToday.items.find((item) => item.key === "PAID_AMOUNT")?.today ??
    0;

  return (
    <div className="min-w-[880px]">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-[20px] leading-[1.3] font-semibold tracking-[-0.01em] text-sz-n-900">
            {dayTitle(now)}
          </h1>
          <p
            className="mt-0.5 text-[12px] tabular-nums text-sz-n-600"
            title={home.todo.note}
          >
            {serverClock(home.asOf)} 기준 · 오늘 {home.todo.processedToday}건
            처리
          </p>
        </div>
        <IntegrationLine integrations={home.integrations} />
      </div>

      <IntegrationBanner integrations={home.integrations} />

      <SectionTitle title="할 일" count={home.todo.total} />
      <TodoBoard todo={home.todo} asOf={home.asOf} />

      <SalesSection
        sales={getHomeSalesMock(now, paidToday)}
        metrics={home.metricsToday}
      />

      <SectionTitle title="일정" />
      <ScheduleSection asOf={home.asOf} todayItems={home.todaySchedule} />

      <OnSale home={home} />
    </div>
  );
}
