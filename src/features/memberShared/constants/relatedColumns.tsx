import type { AdminGroupBuyListItem } from "@/features/groupBuy/types";
import { GroupBuyStatusText } from "@/features/memberShared/components/panel/GroupBuyStatusText";
import { SettlementStatusText } from "@/features/memberShared/components/panel/SettlementStatusText";
import type { StatColumn } from "@/features/memberShared/components/panel/StatTable";
import type { MemberSide } from "@/features/memberShared/services/memberRelatedService";
import { wallMonthDay, won } from "@/features/memberShared/utils/format";
import { payoutOf } from "@/features/memberShared/utils/related";
import type { SettlementListItem } from "@/features/settlement/types";

/*
  브랜드 · 인플루언서 상세가 함께 쓰는 공구 · 정산 표의 열 — 브랜드 화면은 인플루언서를, 인플루언서 화면은 브랜드를 적는다.
*/

const COUNTERPART: Record<MemberSide, string> = {
  brand: "인플루언서",
  creator: "브랜드",
};

export function groupBuyColumns(
  side: MemberSide
): Array<StatColumn<AdminGroupBuyListItem>> {
  return [
    { key: "title", header: "공구", render: (row) => row.title },
    {
      key: "partner",
      header: COUNTERPART[side],
      width: 168,
      render: (row) => (side === "brand" ? row.creatorName : row.brandName),
    },
    {
      key: "period",
      header: "판매 기간",
      width: 140,
      render: (row) =>
        `${wallMonthDay(row.startAt)} ~ ${wallMonthDay(row.endAt)}`,
    },
    {
      key: "status",
      header: "상태",
      width: 132,
      render: (row) => <GroupBuyStatusText row={row} />,
    },
  ];
}

export function settlementColumns(
  side: MemberSide
): Array<StatColumn<SettlementListItem>> {
  return [
    { key: "title", header: "공구", render: (row) => row.groupBuyTitle },
    {
      key: "partner",
      header: COUNTERPART[side],
      width: 168,
      render: (row) => (side === "brand" ? row.showroomName : row.brandName),
    },
    {
      key: "status",
      header: "상태",
      width: side === "brand" ? 140 : 160,
      render: (row) => <SettlementStatusText row={row} />,
    },
    {
      key: "amount",
      header: "금액",
      width: 132,
      align: "right",
      render: (row) => won(payoutOf(side, row)),
    },
  ];
}
