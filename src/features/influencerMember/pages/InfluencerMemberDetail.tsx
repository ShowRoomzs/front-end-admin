import { HistorySection } from "@/common/components/Panel/HistorySection";
import { MemoSection } from "@/common/components/Panel/MemoSection";
import { DetailTitleBar } from "@/common/components/Panel/PageTitleBar";
import { PanelSide, PanelSideBody } from "@/common/components/Panel/PanelSide";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import {
  InfluencerActionModals,
  type InfluencerModalKind,
} from "@/features/influencerMember/components/InfluencerActionModals";
import { InfluencerActions } from "@/features/influencerMember/components/InfluencerActions";
import { InfluencerContact } from "@/features/influencerMember/components/InfluencerContact";
import { InfluencerHandling } from "@/features/influencerMember/components/InfluencerHandling";
import { InfluencerInfo } from "@/features/influencerMember/components/InfluencerInfo";
import { InfluencerStats } from "@/features/influencerMember/components/InfluencerStats";
import {
  TaxTypeConfirm,
  TaxTypeSection,
  type FoundTaxType,
} from "@/features/influencerMember/components/TaxTypeSection";
import { INFLUENCER_MEMO_PLACEHOLDER } from "@/features/influencerMember/constants/copy";
import { INFLUENCER_MEMBER_LIST_PATH } from "@/features/influencerMember/constants/params";
import { useCreatorUnmaskGuard } from "@/features/influencerMember/hooks/useCreatorUnmaskGuard";
import {
  useGetInfluencerMemberDetail,
  useInfluencerHistories,
  useInfluencerMemberActions,
  useInfluencerMemos,
  useInfluencerOverview,
} from "@/features/influencerMember/hooks/useInfluencerMember";
import type { AdminCreatorDetail } from "@/features/influencerMember/types";
import {
  creatorHistoryEntry,
  creatorName,
  creatorStatus,
  needsTaxTypeCheck,
} from "@/features/influencerMember/utils/view";
import { MemberStatusText } from "@/features/memberShared/components/panel/memberCells";
import { MemberDetailPlaceholder } from "@/features/memberShared/components/panel/MemberDetailPlaceholder";
import { eventDate } from "@/features/memberShared/utils/format";
import { useState } from "react";
import { useParams } from "react-router-dom";

/** 오른쪽 칸 — 처리 → 연락처 → 메모 → 처리 이력, 맨 아래 결정 버튼 */
function InfluencerSide(props: {
  detail: AdminCreatorDetail;
  onOpen: (kind: InfluencerModalKind) => void;
}) {
  const { detail, onOpen } = props;
  const isWithdrawn = detail.status === "WITHDRAWN";
  const memos = useInfluencerMemos(detail.creatorId);
  const memoTotal = memos.data?.total ?? 0;
  const histories = useInfluencerHistories(detail);
  const { createMemo } = useInfluencerMemberActions(detail.creatorId);
  // 처음에는 인플루언서가 고른 유형이 골라져 있다
  const [foundTaxType, setFoundTaxType] = useState<FoundTaxType>(
    detail.business.taxType ?? ""
  );
  const needsCheck = needsTaxTypeCheck(detail);
  const hasWithdrawal = !!detail.rail.withdrawalReview;
  const taxTypeConfirm = (
    <TaxTypeConfirm detail={detail} found={foundTaxType} />
  );

  return (
    <PanelSide>
      <PanelSideBody>
        <InfluencerHandling detail={detail} isFull />
        {needsCheck && (
          <TaxTypeSection
            detail={detail}
            found={foundTaxType}
            onChange={setFoundTaxType}
            confirm={hasWithdrawal && taxTypeConfirm}
          />
        )}
        {!isWithdrawn && <InfluencerContact detail={detail} isFull />}
        {(!isWithdrawn || memoTotal > 0) && (
          <MemoSection
            memos={memos.data?.content ?? []}
            total={memoTotal}
            placeholder={INFLUENCER_MEMO_PLACEHOLDER}
            onCreate={isWithdrawn ? undefined : createMemo.mutateAsync}
          />
        )}
        <HistorySection
          isCollapsible
          items={histories.items.map(creatorHistoryEntry)}
          total={histories.total}
          onLoadMore={histories.onLoadMore}
        />
      </PanelSideBody>
      <InfluencerActions
        detail={detail}
        isFull
        decision={needsCheck && taxTypeConfirm}
        onOpen={onOpen}
      />
    </PanelSide>
  );
}

/** 인플루언서 상세(시안 18 rev.7) — 왼쪽 숫자 5개와 목록 · 정보, 오른쪽 처리 · 연락처 · 메모 · 이력 */
export default function InfluencerMemberDetail() {
  const creatorId = Number(useParams().creatorId);
  const {
    data: detail,
    isLoading,
    refetch,
  } = useGetInfluencerMemberDetail(creatorId);
  const overview = useInfluencerOverview(creatorId);
  const [modal, setModal] = useState<InfluencerModalKind | null>(null);
  useCreatorUnmaskGuard(creatorId, detail);

  // 처음 여는 숫자가 공구 수에 달려 있어 함께 기다린다
  if (!detail || overview.isPending) {
    return (
      <MemberDetailPlaceholder
        noun="인플루언서"
        listPath={INFLUENCER_MEMBER_LIST_PATH}
        isLoading={isLoading || !!detail}
        onRetry={refetch}
      />
    );
  }

  const { joinedAt, onboardingApprovedAt } = detail.basic;

  return (
    <>
      <DetailTitleBar
        title={creatorName(detail)}
        listPath={INFLUENCER_MEMBER_LIST_PATH}
        backLabel="인플루언서 목록으로"
        meta={
          <>
            <MemberStatusText status={creatorStatus(detail)} isTitle />
            {[
              detail.memberNo,
              joinedAt && `${eventDate(joinedAt)} 가입`,
              onboardingApprovedAt &&
                `${eventDate(onboardingApprovedAt)} 입점 승인`,
            ]
              .filter(Boolean)
              .map((text) => ` · ${text}`)}
          </>
        }
      />
      <SplitPanel key={creatorId} layout="detail">
        <PanelMain>
          <InfluencerStats
            detail={detail}
            operations={overview.data?.operations}
          />
          <InfluencerInfo detail={detail} activity={overview.data?.activity} />
        </PanelMain>
        <InfluencerSide detail={detail} onOpen={setModal} />
      </SplitPanel>
      <InfluencerActionModals
        detail={detail}
        modal={modal}
        onClose={() => setModal(null)}
      />
    </>
  );
}
