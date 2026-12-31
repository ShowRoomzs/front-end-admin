import { formatKRW, formatPercent } from "@/features/contract/utils/format";

/** 리워드를 담은 상품 줄 — 계약 · 공구 응답이 같은 모양으로 준다 */
export interface RewardItem {
  /** 값이 있으면 %로 정한 계약, null이면 옵션마다 1개당 금액으로 정한 계약(AJ-70) */
  rewardRate: number | null;
  /** 옵션 줄이 없을 때 쓰는 1개당 금액 */
  unitReward: number | null;
  options?: Array<{ unitReward?: number | null }>;
}

/** 옵션마다 정한 1개당 리워드 — 옵션 줄에 금액이 없으면 상품에 적힌 금액 하나 */
export function unitRewards(item: RewardItem): Array<number> {
  const values = (item.options ?? [])
    .map((option) => option.unitReward)
    .filter((value): value is number => value != null);
  if (values.length > 0) return values;
  return item.unitReward === null ? [] : [item.unitReward];
}

/** 「2,640원 ~ 8,700원」 — 금액이 하나면 「2,640원」 */
export function rewardRangeText(values: Array<number>): string {
  if (values.length === 0) return "—";
  const min = Math.min(...values);
  const max = Math.max(...values);
  return min === max ? formatKRW(min) : `${formatKRW(min)} ~ ${formatKRW(max)}`;
}

/** 「1개당 리워드 2,640원」. %로 정한 계약은 정한 그대로 「리워드율 10%」 */
export function rewardText(item: RewardItem): string {
  return item.rewardRate === null
    ? `1개당 리워드 ${rewardRangeText(unitRewards(item))}`
    : `리워드율 ${formatPercent(item.rewardRate)}`;
}
