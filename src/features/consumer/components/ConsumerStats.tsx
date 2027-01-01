import { StatPane, StatTabs } from "@/common/components/Panel/DetailBlocks";
import type { ClaimListItem } from "@/features/claim/types";
import { useConsumerClaims } from "@/features/consumer/hooks/useConsumerDetail";
import type {
  ConsumerDetail,
  ConsumerRecentInquiry,
  ConsumerRecentOrder,
  ConsumerStat,
} from "@/features/consumer/types/consumerDetail";
import {
  consumerListPath,
  inquiryCounts,
  inquiryStatus,
  orderBrand,
  orderPath,
  orderProduct,
  orderStatus,
  recentInquiryPath,
} from "@/features/consumer/utils/view";
import {
  StatTable,
  type StatColumn,
} from "@/features/memberShared/components/panel/StatTable";
import { eventDate, won } from "@/features/memberShared/utils/format";
import { claimPath } from "@/features/memberShared/utils/related";
import { useState } from "react";

const ORDER_COLUMNS: Array<StatColumn<ConsumerRecentOrder>> = [
  { key: "product", header: "상품", render: orderProduct },
  {
    key: "brand",
    header: "브랜드",
    width: 132,
    narrowWidth: 104,
    render: orderBrand,
  },
  {
    key: "status",
    header: "상태",
    width: 108,
    narrowWidth: 84,
    render: orderStatus,
  },
  {
    key: "amount",
    header: "결제 금액",
    width: 112,
    align: "right",
    render: (row) => won(row.totalAmount),
  },
  {
    key: "paidAt",
    header: "주문일",
    width: 116,
    narrowWidth: 104,
    render: (row) => eventDate(row.paidAt),
  },
];

const CLAIM_COLUMNS: Array<StatColumn<ClaimListItem>> = [
  {
    key: "product",
    header: "상품",
    render: ({ claim }) => claim.productName,
  },
  {
    key: "type",
    header: "구분",
    width: 76,
    narrowWidth: 60,
    render: ({ claim }) => claim.typeLabel,
  },
  {
    key: "reason",
    header: "사유",
    width: 176,
    narrowWidth: 150,
    render: ({ claim }) => claim.reasonLabel,
  },
  {
    key: "status",
    header: "상태",
    width: 108,
    narrowWidth: 84,
    // 끝난 건은 「완료」 대신 무엇으로 끝났는지
    render: ({ claim }) => claim.outcome?.label ?? claim.statusLabel,
  },
  {
    key: "requestedAt",
    header: "접수일",
    width: 116,
    narrowWidth: 104,
    render: ({ claim }) => eventDate(claim.requestedAt),
  },
];

const INQUIRY_COLUMNS: Array<StatColumn<ConsumerRecentInquiry>> = [
  {
    key: "title",
    header: "제목",
    render: (row) => row.title ?? row.inquiryNumber,
  },
  {
    key: "kind",
    header: "구분",
    width: 88,
    narrowWidth: 76,
    // 서버 이름은 「1:1」 · 「상품」
    render: (row) => (row.kind === "PRODUCT" ? "상품 문의" : "1:1 문의"),
  },
  {
    key: "type",
    header: "유형",
    width: 132,
    narrowWidth: 112,
    render: (row) => row.typeLabel ?? "—",
  },
  {
    key: "status",
    header: "상태",
    width: 96,
    narrowWidth: 84,
    render: inquiryStatus,
  },
  {
    key: "createdAt",
    header: "접수일",
    width: 116,
    narrowWidth: 104,
    render: (row) => eventDate(row.createdAt),
  },
];

/** 「상품 문의 1건 모두 보기」 — 건수를 모르면 숫자 없이, 0건이면 링크도 없다 */
function inquiryLinks(detail: ConsumerDetail) {
  const counts = inquiryCounts(detail);
  return [
    {
      label: "상품 문의",
      target: "PRODUCT_INQUIRIES" as const,
      count: counts?.product,
    },
    {
      label: "1:1 문의",
      target: "INQUIRIES" as const,
      count: counts?.oneToOne,
    },
  ]
    .filter((item) => item.count !== 0)
    .map((item) => ({
      label: `${item.label}${item.count ? ` ${item.count}건` : ""} 모두 보기`,
      to: consumerListPath(item.target, detail.userId),
    }));
}

/** 상세 왼쪽 위 — 주문 · 반품과 교환 · 문의(시안 13). 처음에는 주문이 열린다 */
export function ConsumerStats(props: {
  detail: ConsumerDetail;
  initialStat?: ConsumerStat;
}) {
  const { detail, initialStat = "ORDERS" } = props;
  const { userId, judgement, recentOrders, recentInquiries } = detail;
  const [stat, setStat] = useState(initialStat);

  // 탈퇴하면 서버가 거래 숫자를 비운다 — 목록의 건수로 대신한다
  const isWithdrawn = detail.status === "WITHDRAWN";
  const claims = useConsumerClaims(userId, stat === "CLAIMS" || isWithdrawn);
  const claimCount =
    judgement.claimOrderCount ?? claims.data?.pageInfo.totalResults;
  const claimRate =
    claimCount && judgement.claimRate !== null
      ? `${judgement.claimRate}%`
      : undefined;
  const countText = (count: number | undefined) =>
    count === undefined ? "–" : `${count.toLocaleString()}건`;

  return (
    <>
      <StatTabs
        tabs={[
          {
            value: "ORDERS",
            label: "주문",
            text: countText(recentOrders.total),
            isZero: recentOrders.total === 0,
          },
          {
            value: "CLAIMS",
            label: "반품·교환",
            text: countText(claimCount),
            isZero: !claimCount,
            sub: claimRate,
          },
          {
            value: "INQUIRIES",
            label: "문의",
            text: countText(recentInquiries.total),
            isZero: recentInquiries.total === 0,
          },
        ]}
        value={stat}
        onChange={setStat}
      />
      <StatPane>
        {stat === "ORDERS" && (
          <StatTable
            columns={ORDER_COLUMNS}
            rows={recentOrders.content}
            rowKey={(row) => row.orderId}
            rowPath={(row) => orderPath(row.orderId)}
            empty="아직 주문이 없습니다"
            note={[
              detail.totalPurchaseAmount !== null &&
                `누적 구매액 ${won(detail.totalPurchaseAmount)}`,
              !isWithdrawn &&
                detail.thisMonthPurchaseAmount !== null &&
                `이번 달 ${won(detail.thisMonthPurchaseAmount)}`,
            ]
              .filter(Boolean)
              .join(" · ")}
            links={[
              {
                label: `주문 관리에서 ${countText(recentOrders.total)} 모두 보기`,
                to: consumerListPath("ORDERS", userId),
              },
            ]}
          />
        )}
        {stat === "CLAIMS" && (
          <StatTable
            columns={CLAIM_COLUMNS}
            rows={claims.data?.content}
            isError={claims.isError}
            rowKey={(row) => row.claim.claimId}
            rowPath={(row) => claimPath(row.claim.claimId)}
            empty="반품·교환이 없습니다"
            note={claimRate && `누적 주문의 ${claimRate}`}
            links={[
              {
                label: "반품·교환에서 모두 보기",
                to: consumerListPath("CLAIMS", userId),
              },
            ]}
          />
        )}
        {stat === "INQUIRIES" && (
          <StatTable
            columns={INQUIRY_COLUMNS}
            rows={recentInquiries.content}
            rowKey={(row) => `${row.kind}-${row.inquiryId}`}
            rowPath={recentInquiryPath}
            empty="문의가 없습니다"
            links={inquiryLinks(detail)}
          />
        )}
      </StatPane>
    </>
  );
}
