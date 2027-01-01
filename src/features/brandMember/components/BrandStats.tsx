import { useFormatDue } from "@/common/hooks/useDue";
import { issueSearchPath } from "@/features/memberShared/constants/params";
import {
  StatPane,
  StatTabs,
  type StatTab,
} from "@/common/components/Panel/DetailBlocks";
import { DueLabel } from "@/common/components/Panel/DueText";
import {
  INFLUENCER_DETAIL_PATH,
  SETTLEMENT_PATH,
} from "@/features/brandMember/constants/params";
import { useGetBrandConnectedCreators } from "@/features/brandMember/hooks/useBrandMember";
import type {
  AdminBrandConnectedCreator,
  AdminBrandDetail,
  AdminBrandPreContract,
} from "@/features/brandMember/types";
import { brandTasks } from "@/features/brandMember/utils/view";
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

/** 「08.19까지 검토」 「08.15까지 서명」 — 지났으면 「2일 지남」만 */
function ContractDue({ row }: { row: AdminBrandPreContract }) {
  const formatDue = useFormatDue();
  if (!row.dueAt) return <>—</>;
  const due = formatDue(row.dueAt);
  if (due.tone === "over") return <DueLabel due={due} />;
  // 할 일의 기한은 「처리할 일」에서 강조한다. 이 표에는 색 없이 적는다
  return <>{`${due.text} ${row.status === "SIGNING" ? "서명" : "검토"}`}</>;
}

const CONTRACT_COLUMNS: Array<StatColumn<AdminBrandPreContract>> = [
  {
    key: "title",
    header: "계약",
    render: (row) => row.title ?? "제목 없는 계약",
  },
  {
    key: "creator",
    header: "인플루언서",
    width: 168,
    render: (row) => row.partnerName ?? "—",
  },
  {
    key: "status",
    header: "상태",
    width: 140,
    render: (row) => row.statusLabel,
  },
  {
    key: "due",
    header: "기한",
    width: 132,
    render: (row) =>
      row.status === "REVIEW_REJECTED" ? (
        "브랜드가 고치는 중"
      ) : (
        <ContractDue row={row} />
      ),
  },
];

const GROUP_BUY_COLUMNS = groupBuyColumns("brand");
const SETTLEMENT_COLUMNS = settlementColumns("brand");

/** 상세 왼쪽 위 — 숫자 5개와 그 목록(시안 15) */
export function BrandStats({ detail }: { detail: AdminBrandDetail }) {
  const { marketId, brandName, operations, preContracts } = detail;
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
  const settlements = useMemberSettlements(stat === "UNPAID" ? member : null);
  const creators = useGetBrandConnectedCreators(marketId, stat === "CREATORS");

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
      text: `${preContracts.length}건`,
      isZero: preContracts.length === 0,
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
          <MemberTaskPane tasks={tasks} counterpartTitle="브랜드가 할 일" />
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
            rows={preContracts}
            isError={false}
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
                to: `${SETTLEMENT_PATH}?marketId=${marketId}`,
              },
            ]}
          />
        )}
      </StatPane>
    </>
  );
}
