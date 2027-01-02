import { CopyButton } from "@/common/components/Panel/CopyButton";
import { MemoSection } from "@/common/components/Panel/MemoSection";
import {
  PanelSection,
  PanelSide,
  PanelSideBody,
  PanelSideHeader,
} from "@/common/components/Panel/PanelSide";
import { LINK_CLASS } from "@/common/components/Panel/panelStyle";
import { ConsumerHandling } from "@/features/consumer/components/ConsumerHandling";
import { ConsumerIdentitySummary } from "@/features/consumer/components/ConsumerIdentity";
import { CONSUMER_SUMMARY_MEMO_PLACEHOLDER } from "@/features/consumer/constants/copy";
import {
  consumerDetailPath,
  SUMMARY_INQUIRY_COUNT,
  SUMMARY_ORDER_COUNT,
} from "@/features/consumer/constants/detail";
import { CONSUMER_PROVIDER_LABELS } from "@/features/consumer/constants/params";
import {
  useConsumerDetailMutations,
  useConsumerMemos,
} from "@/features/consumer/hooks/useConsumerDetail";
import type {
  ConsumerDetail,
  ConsumerDetailLinkState,
} from "@/features/consumer/types/consumerDetail";
import {
  consumerListPath,
  consumerStatus,
  consumerTasks,
  inquiryCounts,
  inquiryStatus,
  orderBrand,
  orderPath,
  orderProduct,
  isRefundFailed,
  orderStatus,
  recentInquiryPath,
} from "@/features/consumer/utils/view";
import { MemberStatusText } from "@/features/memberShared/components/panel/memberCells";
import {
  FactSection,
  MemberActions,
  Sub,
  type MemberFact,
} from "@/features/memberShared/components/panel/MemberSections";
import { MemberTaskSection } from "@/features/memberShared/components/panel/MemberTasks";
import { eventDate, won } from "@/features/memberShared/utils/format";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Link, useLocation } from "react-router-dom";

/** 시안 `.gl` — 왼쪽 링크 · 오른쪽 12px 상태 */
function LinkList(props: {
  items: Array<{
    key: string | number;
    to: string;
    text: string;
    end: string;
    isWarning?: boolean;
  }>;
}) {
  return (
    <ul className="text-[13px] leading-5">
      {props.items.map((item) => (
        <li
          key={item.key}
          className="flex items-center justify-between gap-2.5 py-1"
        >
          <Link to={item.to} className={`${LINK_CLASS} min-w-0 truncate`}>
            {item.text}
          </Link>
          <span
            className={cn(
              "shrink-0 text-[12px]",
              item.isWarning
                ? "font-semibold text-sz-warning-text"
                : "text-sz-n-600"
            )}
          >
            {item.end}
          </span>
        </li>
      ))}
    </ul>
  );
}

function RecentOrders({ detail }: { detail: ConsumerDetail }) {
  const { total, content } = detail.recentOrders;
  if (total === 0) return null;

  return (
    <PanelSection
      title="최근 주문"
      action={
        <Link
          to={consumerListPath("ORDERS", detail.userId)}
          className={`${LINK_CLASS} text-[13px]`}
        >
          {total.toLocaleString()}건 모두 보기 ↗
        </Link>
      }
    >
      <LinkList
        items={content.slice(0, SUMMARY_ORDER_COUNT).map((order) => ({
          key: order.orderId,
          to: orderPath(order.orderId),
          text: `${orderProduct(order)} · ${orderBrand(order)}`,
          end: orderStatus(order),
          isWarning: isRefundFailed(order),
        }))}
      />
    </PanelSection>
  );
}

/** 1:1 문의와 상품 문의가 섞여 있으면 「모두 보기」는 둘을 함께 보여 주는 상세로 간다 */
function RecentInquiries({ detail }: { detail: ConsumerDetail }) {
  const { search } = useLocation();
  const { total, content } = detail.recentInquiries;
  if (total === 0) return null;

  const counts = inquiryCounts(detail);
  let to = consumerDetailPath(detail.userId);
  let state: ConsumerDetailLinkState | undefined;
  if (counts?.product === 0) {
    to = consumerListPath("INQUIRIES", detail.userId);
  } else if (counts?.oneToOne === 0) {
    to = consumerListPath("PRODUCT_INQUIRIES", detail.userId);
  } else {
    state = { listSearch: search, stat: "INQUIRIES" };
  }

  return (
    <PanelSection
      title="최근 문의"
      action={
        <Link to={to} state={state} className={`${LINK_CLASS} text-[13px]`}>
          {total.toLocaleString()}건 모두 보기 ↗
        </Link>
      }
    >
      <LinkList
        items={content.slice(0, SUMMARY_INQUIRY_COUNT).map((row) => ({
          key: `${row.kind}-${row.inquiryId}`,
          to: recentInquiryPath(row),
          text: row.title ?? row.inquiryNumber,
          end: inquiryStatus(row),
        }))}
      />
    </PanelSection>
  );
}

/** 소비자 목록의 오른쪽 요약(시안 12 rev.3 · 420px) */
export function ConsumerSummary(props: {
  detail: ConsumerDetail;
  keyword: string;
  onRelease: () => void;
}) {
  const { detail, keyword, onRelease } = props;
  const { search } = useLocation();
  const { userId, judgement, recentOrders } = detail;

  const isWithdrawn = detail.status === "WITHDRAWN";
  const memos = useConsumerMemos(detail);
  const { createMemo } = useConsumerDetailMutations(userId);
  const tasks = consumerTasks(detail);

  const small = (text: ReactNode) => (
    <span className="font-normal">
      <Sub>{text}</Sub>
    </span>
  );
  const facts: Array<MemberFact> = [
    {
      label: "가입일",
      value: eventDate(detail.createdAt),
      sub: !isWithdrawn && small(CONSUMER_PROVIDER_LABELS[detail.providerType]),
    },
    {
      label: "누적 주문",
      value: `${(judgement.orderCount ?? recentOrders.total).toLocaleString()}건`,
    },
  ];
  if (!isWithdrawn) {
    facts.push(
      { label: "누적 구매액", value: won(judgement.purchaseAmount) },
      {
        label: "반품·교환",
        value: `${(judgement.claimOrderCount ?? 0).toLocaleString()}건`,
        sub:
          !!judgement.claimOrderCount &&
          judgement.claimRate !== null &&
          small(`${judgement.claimRate}%`),
      }
    );
  }

  return (
    <PanelSide>
      <PanelSideHeader
        title={detail.nickname}
        meta={
          <>
            <MemberStatusText status={consumerStatus(detail.status)} isStrong />{" "}
            · {detail.memberNo}
            <CopyButton text={detail.memberNo} />
          </>
        }
        action={
          <Link
            to={consumerDetailPath(userId)}
            state={{ listSearch: search } satisfies ConsumerDetailLinkState}
            className={LINK_CLASS}
          >
            상세 보기 ↗
          </Link>
        }
      />
      <PanelSideBody key={userId}>
        <ConsumerHandling detail={detail} />
        {!isWithdrawn && (
          <>
            <ConsumerIdentitySummary detail={detail} keyword={keyword} />
            <MemberTaskSection title="처리할 일" tasks={tasks.operator} />
            <MemberTaskSection
              title="브랜드가 할 일"
              tasks={tasks.counterpart}
            />
            <RecentOrders detail={detail} />
            <RecentInquiries detail={detail} />
          </>
        )}
        {(!isWithdrawn || memos.total > 0) && (
          <MemoSection
            memos={memos.content}
            total={memos.total}
            placeholder={CONSUMER_SUMMARY_MEMO_PLACEHOLDER}
            onCreate={isWithdrawn ? undefined : createMemo.mutateAsync}
          />
        )}
        <FactSection facts={facts} />
      </PanelSideBody>
      <MemberActions
        onRelease={detail.statusCard.actions.canRelease ? onRelease : undefined}
      />
    </PanelSide>
  );
}
