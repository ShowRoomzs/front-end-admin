import { useGetInfluencerMemberDetail } from "@/features/influencerMember/hooks/useInfluencerMember";
import { CopyButton } from "@/common/components/Panel/CopyButton";
import {
  KvList,
  KvRow,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import { useGetCategory } from "@/features/category/hooks/useGetCategory";
import { findByPath } from "@/features/category/utils/category";
import JumpRow from "@/features/contract/components/detail/JumpRow";
import {
  BRAND_PATH,
  INFLUENCER_PATH,
} from "@/features/contract/constants/params";
import type { AdminContractDetail } from "@/features/contract/types";
import { monthDayTime } from "@/features/contract/utils/datetime";
import { formatKRW } from "@/features/contract/utils/format";
import { rewardText } from "@/features/contract/utils/reward";
import {
  fixedFeeNote,
  isV19,
  isFixedFeeOver,
  joinDot,
  reviewChecks,
  rewardTaxText,
  sampleText,
  secondaryUseText,
} from "@/features/contract/utils/view";
import { parseServerDateTime } from "@/common/utils/formatDate";
import { productPath } from "@/features/product/constants/params";

interface JumpProps {
  detail: AdminContractDetail;
  onJump: (key: string) => void;
}

/** 검토에서 먼저 볼 것 — 기준을 넘은 값과 브랜드가 직접 바꾼 고시 양식 */
export function ReviewChecks(props: JumpProps) {
  const { detail, onJump } = props;
  const { categoryMap } = useGetCategory(
    detail.productNotices.some((notice) => notice.noticeTypeOverridden)
  );
  const checks = reviewChecks(
    detail,
    (path) => findByPath(categoryMap, path)?.notice?.label
  );
  return (
    <PanelSection title="확인할 것">
      {checks.length === 0 && (
        <p className="text-[13px] leading-5 text-sz-n-600">
          기준을 넘은 값이 없습니다.
        </p>
      )}
      {checks.map((check) => {
        const { jump, productId } = check;
        return (
          <JumpRow
            key={check.key}
            label={check.label}
            note={
              productId === undefined ? (
                check.reason
              ) : (
                <>
                  {check.reason}
                  <PanelLink to={productPath(productId)} className="block">
                    상품 보기
                  </PanelLink>
                </>
              )
            }
            onJump={jump ? () => onJump(jump) : undefined}
          >
            {check.name} <b>{check.value}</b>
          </JumpRow>
        );
      })}
    </PanelSection>
  );
}

export function ContractInfo(props: JumpProps) {
  const { detail, onJump } = props;
  const { contract, items, fixedFee, content } = detail;
  const first = items[0];
  // 사업자의 과세유형은 계약 상세에 없어 인플루언서 상세에서 읽는다
  const isBusiness = detail.settlement.withholdingType === "TAX_INVOICE";
  const { data: creator } = useGetInfluencerMemberDetail(
    isBusiness ? (contract.creator?.creatorId ?? null) : null
  );
  const taxText = rewardTaxText(detail, creator?.business?.taxType);
  // 기준을 넘은 원고료는 바로 위 「확인할 것」에 있어 되풀이하지 않는다
  const isFeeShownAbove =
    contract.status === "REVIEW_PENDING" && isFixedFeeOver(fixedFee);
  const posts = joinDot(
    !!content.feedCount && `피드 ${content.feedCount}`,
    !!content.reelsCount && `릴스 ${content.reelsCount}`,
    !!content.storyCount && `스토리 ${content.storyCount}`
  );

  return (
    <PanelSection title="계약 정보">
      <KvList labelWidth={116}>
        <KvRow label="브랜드">
          <PanelLink to={`${BRAND_PATH}/${contract.brand.marketId}`}>
            {contract.brand.name}
          </PanelLink>
        </KvRow>
        <KvRow label="인플루언서">
          {contract.creator ? (
            <PanelLink to={`${INFLUENCER_PATH}/${contract.creator.creatorId}`}>
              {contract.creator.name}
            </PanelLink>
          ) : (
            "–"
          )}
        </KvRow>
        <KvRow label="계약번호">
          {contract.contractNumber ?? "–"}
          {contract.contractNumber && (
            <CopyButton text={contract.contractNumber} />
          )}
        </KvRow>
      </KvList>
      <JumpRow label="공구 기간" onJump={() => onJump("period")}>
        {monthDayTime(contract.startAt)} ~ {monthDayTime(contract.endAt)}
      </JumpRow>
      {first && (
        <JumpRow
          label="상품"
          note={`공구가 ${formatKRW(first.groupBuyPrice)} · ${rewardText(first)}`}
          onJump={() => onJump(`item-${first.contractItemId}`)}
        >
          {first.productName}
          {items.length > 1 && ` 외 ${items.length - 1}개`}
        </JumpRow>
      )}
      {taxText && (
        <JumpRow label="리워드 세금" onJump={() => onJump("tax")}>
          {taxText}
        </JumpRow>
      )}
      {!isFeeShownAbove && (
        <JumpRow
          label="원고료(고정 지급)"
          note={fixedFeeNote(detail)}
          onJump={() => onJump("fee")}
        >
          {fixedFee.amount ? formatKRW(fixedFee.amount) : "없음"}
        </JumpRow>
      )}
      <JumpRow
        label="게시물"
        note={
          isV19(detail)
            ? "공동구매 종료 이전까지"
            : joinDot(
                content.dueDate &&
                  `${parseServerDateTime(content.dueDate).format("MM.DD")}까지`,
                content.postRetentionDays &&
                  `공구 종료 후 ${content.postRetentionDays}일 유지`
              )
        }
        onJump={() => onJump("content")}
      >
        {posts || "없음"}
      </JumpRow>
      <JumpRow label="사전 검수" onJump={() => onJump("preReview")}>
        {content.brandPreReview ? "있음" : "없음"}
      </JumpRow>
      <JumpRow label="2차 활용" onJump={() => onJump("secondary")}>
        {secondaryUseText(detail)}
      </JumpRow>
      <JumpRow label="샘플" onJump={() => onJump("sample")}>
        {sampleText(detail)}
      </JumpRow>
      <JumpRow label="비고" onJump={() => onJump("note")}>
        {content.note || "없음"}
      </JumpRow>
    </PanelSection>
  );
}
