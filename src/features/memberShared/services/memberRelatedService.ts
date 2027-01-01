import { apiInstance } from "@/common/lib/apiInstance";
import type { PageResponse } from "@/common/types/page";
import type { AdminGroupBuyListItem } from "@/features/groupBuy/types";
import type {
  SettlementListItem,
  SettlementListResponse,
} from "@/features/settlement/types";

/*
  회원 한 명의 공구 · 정산 — 각 관리 화면의 목록 API를 거른다.
  id로 거를 수 없는 곳은 이름으로 찾은 뒤 이름이 똑같은 줄만 남긴다.
*/

export type MemberSide = "brand" | "creator";

export interface MemberKey {
  side: MemberSide;
  /** marketId · creatorId */
  id: number;
  /** 브랜드명 · 쇼룸명 */
  name: string;
}

export interface RelatedList<T> {
  items: Array<T>;
  /** 한 번에 받는 수를 넘어 다 세지 못했다 */
  isPartial: boolean;
}

const SIZE = 100;
export const memberRelatedService = {
  /** 판매 중인 공구 — 끝나는 날이 가까운 순 */
  getSellingGroupBuys: async (
    member: MemberKey
  ): Promise<RelatedList<AdminGroupBuyListItem>> => {
    const { data } = await apiInstance.get<PageResponse<AdminGroupBuyListItem>>(
      "/admin/group-buys",
      {
        params: {
          tab: "IN_PROGRESS",
          sort: "END_AT_ASC",
          page: 1,
          size: SIZE,
          ...(member.side === "brand"
            ? { marketId: member.id }
            : { keyword: member.name }),
        },
      }
    );
    return {
      items:
        member.side === "brand"
          ? data.content
          : data.content.filter((row) => row.creatorName === member.name),
      isPartial: data.pageInfo.hasNext,
    };
  },

  /** 정산 — 지급 예정일 순은 화면이 다시 세운다 */
  getSettlements: async (
    member: Pick<MemberKey, "side" | "id">
  ): Promise<RelatedList<SettlementListItem>> => {
    const { data } = await apiInstance.get<
      SettlementListResponse<SettlementListItem>
    >("/admin/settlements", {
      params: {
        tab: "ALL",
        page: 1,
        size: SIZE,
        ...(member.side === "brand"
          ? { marketId: member.id }
          : { creatorId: member.id }),
      },
    });
    return { items: data.content, isPartial: data.pageInfo.hasNext };
  },
};
