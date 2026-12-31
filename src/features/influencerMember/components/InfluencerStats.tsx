import { issueSearchPath } from "@/features/memberShared/constants/params";
import {
  StatPane,
  StatTabs,
  type StatTab,
} from "@/common/components/Panel/DetailBlocks";
import { TEXT_OVER } from "@/common/components/Panel/panelStyle";
import {
  BRAND_DETAIL_PATH,
  CONTRACT_PATH,
  GROUP_BUY_PATH,
  RECENT_PAID_COUNT,
  SETTLEMENT_PATH,
} from "@/features/influencerMember/constants/params";
import {
  useInfluencerConnections,
  useInfluencerContracts,
  useInfluencerSettlements,
} from "@/features/influencerMember/hooks/useInfluencerMember";
import type {
  AdminCreatorConnectionRow,
  AdminCreatorContractRow,
  AdminCreatorDetail,
  AdminCreatorOverview,
  AdminCreatorSettlementRow,
} from "@/features/influencerMember/types";
import {
  creatorName,
  creatorTasks,
  isRewardPaid,
  paidRewardText,
  rewardRows,
} from "@/features/influencerMember/utils/view";
import { MemberTaskPane } from "@/features/memberShared/components/panel/MemberTasks";
import {
  StatTable,
  type StatColumn,
} from "@/features/memberShared/components/panel/StatTable";
import { groupBuyColumns } from "@/features/memberShared/constants/relatedColumns";
import { useMemberGroupBuys } from "@/features/memberShared/hooks/useMemberRelated";
import {
  eventDate,
  eventMonthDay,
  wallMonthDay,
  won,
} from "@/features/memberShared/utils/format";
import {
  groupBuyPath,
  settlementPath,
} from "@/features/memberShared/utils/related";
import { countTasks } from "@/features/memberShared/utils/tasks";
import { useState } from "react";

type InfluencerStat =
  | "TASKS"
  | "GROUP_BUYS"
  | "BRANDS"
  | "CONTRACTS"
  | "REWARDS";

/** 지난 계약 — 서버가 함께 내려 회색으로 둔다(AF-44) */
const ENDED_CONTRACTS = ["DECLINED", "EXPIRED", "CANCELED", "TERMINATED"];

const GROUP_BUY_COLUMNS = groupBuyColumns("creator");

const isConnected = (row: AdminCreatorConnectionRow) =>
  row.status === "CONNECTED";

const BRAND_COLUMNS: Array<StatColumn<AdminCreatorConnectionRow>> = [
  {
    key: "name",
    header: "브랜드",
    render: (row) => row.marketName ?? "탈퇴한 브랜드",
  },
  {
    key: "connectedAt",
    header: "연결일",
    width: 140,
    render: (row) => eventDate(row.connectedAt),
  },
  {
    key: "groupBuys",
    header: "판매 중인 공구",
    width: 140,
    render: (row) => `${row.sellingGroupBuyCount.toLocaleString()}건`,
  },
  {
    key: "status",
    header: "상태",
    width: 132,
    render: (row) => (isConnected(row) ? "연결 중" : "연결 종료"),
  },
];

const CONTRACT_COLUMNS: Array<StatColumn<AdminCreatorContractRow>> = [
  {
    key: "title",
    header: "계약",
    render: (row) => row.title ?? "제목 없는 계약",
  },
  {
    key: "brand",
    header: "브랜드",
    width: 132,
    render: (row) => row.marketName ?? "—",
  },
  {
    key: "status",
    header: "상태",
    width: 108,
    render: (row) => row.statusLabel,
  },
  {
    key: "fee",
    header: "원고료(고정 지급)",
    width: 124,
    render: (row) => (row.fixedFeeAmount ? won(row.fixedFeeAmount) : "없음"),
  },
  {
    key: "trigger",
    header: "지급 시점",
    width: 168,
    render: (row) =>
      row.fixedFeeAmount ? (row.fixedFeeTriggerLabel ?? "—") : "—",
  },
];

/** 「08.18 지급 예정」 「07.10 지급 완료」 — 나머지는 정산 관리와 같은 이름 */
function RewardStatus({ row }: { row: AdminCreatorSettlementRow }) {
  if (isRewardPaid(row)) return <>{eventMonthDay(row.paidAt)} 지급 완료</>;
  if (row.creatorPayoutStatus === "FAILED") {
    return (
      <span className={TEXT_OVER}>
        {row.creatorPayoutStatusLabel ?? "지급 실패"}
      </span>
    );
  }
  if (
    row.creatorPayoutStatus === "HELD" ||
    row.creatorPayoutStatus === "BLOCKED"
  ) {
    return <>{row.creatorPayoutStatusLabel ?? row.statusLabel}</>;
  }
  if (row.payoutDueDate)
    return <>{wallMonthDay(row.payoutDueDate)} 지급 예정</>;
  return <>{row.statusLabel}</>;
}

const REWARD_COLUMNS: Array<StatColumn<AdminCreatorSettlementRow>> = [
  {
    key: "title",
    header: "공구",
    render: (row) => row.groupBuyTitle ?? row.settlementNumber,
  },
  {
    key: "brand",
    header: "브랜드",
    width: 168,
    render: (row) => row.marketName ?? "—",
  },
  {
    key: "status",
    header: "상태",
    width: 160,
    render: (row) => <RewardStatus row={row} />,
  },
  {
    key: "amount",
    header: "리워드(세전)",
    width: 132,
    align: "right",
    render: (row) => won(row.rewardAmount),
  },
];

/** 상세 왼쪽 위 — 숫자 5개와 그 목록(시안 18) */
export function InfluencerStats(props: {
  detail: AdminCreatorDetail;
  /** 불러오지 못했으면 `undefined` */
  operations: AdminCreatorOverview["operations"] | undefined;
}) {
  const { detail, operations } = props;
  const { creatorId } = detail;
  const name = creatorName(detail);
  const tasks = creatorTasks(detail);
  const taskCount = countTasks(tasks);

  // 처음에는 할 일이 있는 자리를 연다. 처리해서 0건이 돼도 보던 자리를 옮기지 않는다
  const [stat, setStat] = useState<InfluencerStat>(() => {
    if (detail.status === "WITHDRAWN") return "REWARDS";
    if (taskCount > 0) return "TASKS";
    return operations?.sellingGroupBuyCount ? "GROUP_BUYS" : "BRANDS";
  });

  const groupBuys = useMemberGroupBuys(
    stat === "GROUP_BUYS" ? { side: "creator", id: creatorId, name } : null
  );
  // 계약 수는 숫자 칸에도 쓰여 처음부터 불러온다
  const contracts = useInfluencerContracts(creatorId);
  const connections = useInfluencerConnections(creatorId, stat === "BRANDS");
  const settlements = useInfluencerSettlements(creatorId, stat === "REWARDS");

  const contractCount = contracts.data?.pageInfo.totalResults;
  const byName = `?keyword=${encodeURIComponent(name)}`;
  const countTab = (
    value: InfluencerStat,
    label: string,
    amount: number | undefined,
    unit: string
  ): StatTab<InfluencerStat> => ({
    value,
    label,
    text: amount === undefined ? "–" : `${amount.toLocaleString()}${unit}`,
    isZero: !amount,
  });

  return (
    <>
      <StatTabs
        tabs={[
          countTab("TASKS", "처리할 일", taskCount, "건"),
          countTab(
            "GROUP_BUYS",
            "판매 중인 공구",
            operations?.sellingGroupBuyCount,
            "건"
          ),
          countTab(
            "BRANDS",
            "연결 브랜드",
            operations?.connectedBrandCount,
            "곳"
          ),
          countTab("CONTRACTS", "계약", contractCount, "건"),
          countTab(
            "REWARDS",
            "지급 전 리워드",
            operations?.rewardInProgressAmount,
            "원"
          ),
        ]}
        value={stat}
        onChange={setStat}
      />
      <StatPane>
        {stat === "TASKS" && (
          <MemberTaskPane
            tasks={tasks}
            counterpartTitle="인플루언서가 할 일"
            note={
              detail.status === "WITHDRAWN"
                ? undefined
                : "공구 · 게시물 · 계약에서 생기는 할 일과 기한은 준비 중입니다. 지금은 각 관리 화면에서 확인합니다."
            }
          />
        )}
        {stat === "GROUP_BUYS" && (
          <StatTable
            columns={GROUP_BUY_COLUMNS}
            rows={groupBuys.data?.items}
            isError={groupBuys.isError}
            rowKey={(row) => row.groupBuyId}
            rowPath={(row) => groupBuyPath(row.groupBuyId)}
            empty="판매 중인 공구가 없습니다"
            links={[
              {
                label: "공구 관리에서 모두 보기",
                to: `${GROUP_BUY_PATH}${byName}`,
              },
            ]}
          />
        )}
        {stat === "BRANDS" && (
          <StatTable
            columns={BRAND_COLUMNS}
            rows={connections.data?.content}
            isError={connections.isError}
            rowKey={(row) => row.connectionId}
            rowPath={(row) => `${BRAND_DETAIL_PATH}/${row.marketId}`}
            isQuietRow={(row) => !isConnected(row)}
            empty="연결된 브랜드가 없습니다"
            links={[{ label: "스레드 찾기", to: issueSearchPath(name) }]}
          />
        )}
        {stat === "CONTRACTS" && (
          <StatTable
            columns={CONTRACT_COLUMNS}
            rows={contracts.data?.content}
            isError={contracts.isError}
            rowKey={(row) => row.contractId}
            rowPath={(row) => `${CONTRACT_PATH}/${row.contractId}`}
            isQuietRow={(row) => ENDED_CONTRACTS.includes(row.status)}
            empty="계약이 없습니다"
            note="원고료(고정 지급)는 브랜드가 직접 줍니다. 지급했는지는 확인할 수 없습니다"
            links={[
              {
                label: "계약 관리에서 모두 보기",
                to: `${CONTRACT_PATH}${byName}`,
              },
            ]}
          />
        )}
        {stat === "REWARDS" && (
          <StatTable
            columns={REWARD_COLUMNS}
            rows={
              settlements.data &&
              rewardRows(settlements.data.content, RECENT_PAID_COUNT)
            }
            isError={settlements.isError}
            rowKey={(row) => row.settlementId}
            rowPath={(row) => settlementPath(row.settlementId)}
            isQuietRow={isRewardPaid}
            empty="정산이 없습니다"
            note={`지금까지 지급한 리워드 ${paidRewardText(settlements.data)}`}
            links={[
              {
                label: "정산 관리에서 모두 보기",
                to: `${SETTLEMENT_PATH}?creatorId=${creatorId}`,
              },
            ]}
          />
        )}
      </StatPane>
    </>
  );
}
