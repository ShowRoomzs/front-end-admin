import type { MemberSide } from "@/features/memberShared/services/memberRelatedService";
import type { SettlementListItem } from "@/features/settlement/types";

export const CHANGE_REQUEST_PATH = "/market/change-requests";

export const groupBuyPath = (id: number) => `/group-buy/${id}`;
export const orderPath = (id: number) => `/order/list?orderId=${id}`;
export const claimPath = (id: number) => `/order/claim?claimId=${id}`;
export const settlementPath = (id: number) => `/settlement/group-buy/${id}`;

/** 그 회원에게 갈 돈 */
export const payoutOf = (side: MemberSide, row: SettlementListItem) =>
  side === "brand" ? row.brandPayoutAmount : row.creatorPayoutAmount;
