import { CopyButton } from "@/common/components/Panel/CopyButton";
import {
  KvList,
  KvRow,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import {
  BRAND_PATH,
  CONTRACT_LIST_PATH,
  INFLUENCER_PATH,
} from "@/features/contract/constants/params";
import { monthDayTime } from "@/features/contract/utils/datetime";
import { formatKRW } from "@/features/contract/utils/format";
import { rewardText } from "@/features/contract/utils/reward";
import { joinDot } from "@/features/contract/utils/view";
import { count, type Detail } from "@/features/groupBuy/utils/view";
import { productPath } from "@/features/product/constants/params";

/** 오른쪽 칸 「공구 정보」 */
export default function GroupBuyInfo({ detail }: { detail: Detail }) {
  const { groupBuy, brand, creator, timeline, items, fixedFee, contract } =
    detail;
  return (
    <PanelSection title="공구 정보">
      <KvList labelWidth={116}>
        <KvRow label="브랜드">
          <PanelLink to={`${BRAND_PATH}/${brand.marketId}`}>
            {brand.name}
          </PanelLink>
        </KvRow>
        <KvRow label="인플루언서">
          <PanelLink to={`${INFLUENCER_PATH}/${creator.creatorId}`}>
            {creator.name}
          </PanelLink>
        </KvRow>
        <KvRow label="공구번호">
          {groupBuy.groupBuyNumber}
          <CopyButton text={groupBuy.groupBuyNumber} />
        </KvRow>
        <KvRow label="판매 기간">
          {monthDayTime(timeline.startAt)} ~ {monthDayTime(timeline.endAt)}
        </KvRow>
        <KvRow label="상품">
          {items.map((item, index) => (
            <span key={item.productId ?? index} className="block [&+&]:mt-2">
              {item.productId === null ? (
                item.productName
              ) : (
                <PanelLink to={productPath(item.productId)}>
                  {item.productName}
                </PanelLink>
              )}
              <small className="block text-[12px] leading-[18px] text-sz-n-600">
                {joinDot(
                  `공구가 ${formatKRW(item.groupBuyPrice)}`,
                  rewardText({ ...item, unitReward: item.expectedUnitReward }),
                  item.minQuantity !== null &&
                    `준비 ${count(item.minQuantity)}개`
                )}
              </small>
              {item.options
                .filter((option) => option.variantName)
                .map((option) => (
                  <small
                    key={option.variantId ?? option.variantName}
                    className="block text-[12px] leading-[18px] text-sz-n-600"
                  >
                    {joinDot(
                      option.variantName,
                      option.salePrice !== null && formatKRW(option.salePrice),
                      item.rewardRate === null &&
                        option.unitReward != null &&
                        `1개당 ${formatKRW(option.unitReward)}`,
                      option.minQuantity !== null &&
                        `${count(option.minQuantity)}개`
                    )}
                  </small>
                ))}
            </span>
          ))}
        </KvRow>
        <KvRow label="원고료(고정 지급)">
          {fixedFee.amount
            ? joinDot(formatKRW(fixedFee.amount), fixedFee.triggerLabel)
            : "없음"}
        </KvRow>
        <KvRow label="계약">
          <PanelLink to={`${CONTRACT_LIST_PATH}/${contract.contractId}`}>
            {contract.contractNumber}
          </PanelLink>
        </KvRow>
      </KvList>
    </PanelSection>
  );
}
