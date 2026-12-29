import { issueSearchPath } from "@/features/memberShared/constants/params";
import {
  StatPane,
  StatTabs,
  type StatTab,
} from "@/common/components/Panel/DetailBlocks";
import { TEXT_FAINT } from "@/common/components/Panel/panelStyle";
import {
  BRAND_CHIP_PATHS,
  INFLUENCER_DETAIL_PATH,
} from "@/features/brandMember/constants/params";
import { useGetBrandConnectedCreators } from "@/features/brandMember/hooks/useBrandMember";
import type {
  AdminBrandConnectedCreator,
  AdminBrandDetail,
} from "@/features/brandMember/types";
import { brandTasks } from "@/features/brandMember/utils/view";
import type { AdminContractListItem } from "@/features/contract/types";
import { MemberTaskPane } from "@/features/memberShared/components/panel/MemberTasks";
import {
  StatTable,
  type StatColumn,
} from "@/features/memberShared/components/panel/StatTable";
import {
  groupBuyColumns,
  settlementColumns,
} from "@/features/memberShared/constants/relatedColumns";
import {
  useBrandOpenContracts,
  useMemberGroupBuys,
  useMemberSettlements,
} from "@/features/memberShared/hooks/useMemberRelated";
import { eventDate, won } from "@/features/memberShared/utils/format";
import {
  groupBuyPath,
  payoutOf,
  settlementPath,
} from "@/features/memberShared/utils/related";
import { countTasks } from "@/features/memberShared/utils/tasks";
import { useState } from "react";

type BrandStat = "TASKS" | "GROUP_BUYS" | "CREATORS" | "CONTRACTS" | "UNPAID";

const isConnected = (row: AdminBrandConnectedCreator) =>
  row.status === "CONNECTED";

const CREATOR_COLUMNS: Array<StatColumn<AdminBrandConnectedCreator>> = [
  {
    key: "name",
    header: "쇼룸",
    render: (row) => row.showroomName ?? "탈퇴한 인플루언서",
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
    render: (row) => `${row.activeGroupBuyCount.toLocaleString()}건`,
  },
  {
    key: "status",
    header: "상태",
    width: 132,
    render: (row) => (isConnected(row) ? "연결 중" : "연결 종료"),
  },
];

const CONTRACT_COLUMNS: Array<StatColumn<AdminContractListItem>> = [
  {
    key: "title",
    header: "계약",
    render: (row) => row.title ?? "제목 없는 계약",
  },
  {
    key: "creator",
    header: "인플루언서",
    width: 168,
    render: (row) => row.creatorName ?? "—",
  },
  {
    key: "status",
    header: "상태",
    width: 140,
    render: (row) => row.statusLabel,
  },
  {
    // 검토 · 서명 기한은 서버가 아직 내리지 않는다(AF-33)
    key: "due",
    header: "기한",
    width: 132,
    render: (row) =>
      row.status === "REVIEW_REJECTED" ? (
        "브랜드가 고치는 중"
      ) : (
        <span className={TEXT_FAINT}>준비 중</span>
      ),
  },
];

const GROUP_BUY_COLUMNS = groupBuyColumns("brand");
const SETTLEMENT_COLUMNS = settlementColumns("brand");

/** 상세 왼쪽 위 — 숫자 5개와 그 목록(시안 15) */
export function BrandStats({ detail }: { detail: AdminBrandDetail }) {
  const { marketId, brandName, operations } = detail;
  const tasks = brandTasks(detail);
  const taskCount = countTasks(tasks);

  // 처음에는 할 일이 있는 자리를 연다. 처리해서 0건이 돼도 보던 자리를 옮기지 않는다
  const [stat, setStat] = useState<BrandStat>(() =>
    taskCount > 0
      ? "TASKS"
      : operations.activeGroupBuyCount > 0
        ? "GROUP_BUYS"
        : "CREATORS"
  );

  const member = { side: "brand" as const, id: marketId, name: brandName };
  const groupBuys = useMemberGroupBuys(stat === "GROUP_BUYS" ? member : null);
  // 계약 수는 숫자 칸에도 쓰여 처음부터 불러온다
  const contracts = useBrandOpenContracts(brandName);
  const settlements = useMemberSettlements(stat === "UNPAID" ? member : null);
  const creators = useGetBrandConnectedCreators(marketId, stat === "CREATORS");

  const contractCount =
    contracts.data && !contracts.data.isPartial
      ? contracts.data.items.length
      : null;
  const byName = `?keyword=${encodeURIComponent(brandName)}`;

  const tabs: Array<StatTab<BrandStat>> = [
    {
      value: "TASKS",
      label: "처리할 일",
      text: `${taskCount.toLocaleString()}건`,
      isZero: taskCount === 0,
    },
    {
      value: "GROUP_BUYS",
      label: "판매 중인 공구",
      text: `${operations.activeGroupBuyCount.toLocaleString()}건`,
      isZero: operations.activeGroupBuyCount === 0,
    },
    {
      value: "CREATORS",
      label: "인플루언서",
      text: `${operations.connectedCreatorCount.toLocaleString()}명`,
      isZero: operations.connectedCreatorCount === 0,
    },
    {
      value: "CONTRACTS",
      label: "성립 전 계약",
      text: contractCount === null ? "–" : `${contractCount}건`,
      isZero: !contractCount,
    },
    {
      value: "UNPAID",
      label: "미정산액",
      text: won(operations.unsettledAmount),
      isZero: operations.unsettledAmount === 0,
    },
  ];

  return (
    <>
      <StatTabs tabs={tabs} value={stat} onChange={setStat} />
      <StatPane>
        {stat === "TASKS" && (
          <MemberTaskPane
            tasks={tasks}
            counterpartTitle="브랜드가 할 일"
            note="공구 · 계약 · 상품에서 생기는 할 일과 기한은 준비 중입니다. 지금은 각 관리 화면에서 확인합니다."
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
                to: `/group-buy${byName}`,
              },
            ]}
          />
        )}
        {stat === "CREATORS" && (
          <StatTable
            columns={CREATOR_COLUMNS}
            rows={creators.data?.content}
            isError={creators.isError}
            rowKey={(row) => row.creatorId}
            rowPath={(row) => `${INFLUENCER_DETAIL_PATH}/${row.creatorId}`}
            isQuietRow={(row) => !isConnected(row)}
            empty="연결된 인플루언서가 없습니다"
            links={[{ label: "스레드 찾기", to: issueSearchPath(brandName) }]}
          />
        )}
        {stat === "CONTRACTS" && (
          <StatTable
            columns={CONTRACT_COLUMNS}
            rows={contracts.data?.items}
            isError={contracts.isError}
            rowKey={(row) => row.contractId}
            rowPath={(row) => `/contract/${row.contractId}`}
            empty="성립 전인 계약이 없습니다"
            links={[
              { label: "계약 관리에서 모두 보기", to: `/contract${byName}` },
            ]}
          />
        )}
        {stat === "UNPAID" && (
          <StatTable
            columns={SETTLEMENT_COLUMNS}
            rows={settlements.data?.items.filter(
              (row) => row.status !== "PAID" && payoutOf("brand", row) > 0
            )}
            isError={settlements.isError}
            rowKey={(row) => row.settlementId}
            rowPath={(row) => settlementPath(row.settlementId)}
            empty="지급하지 않은 정산이 없습니다"
            note={`누적 정산액 ${won(operations.settledAmountTotal)}`}
            links={[
              {
                label: "정산 관리에서 모두 보기",
                to: `${BRAND_CHIP_PATHS.SETTLEMENTS}?marketId=${marketId}`,
              },
            ]}
          />
        )}
      </StatPane>
    </>
  );
}
