import { InfluencerActions } from "@/features/influencerMember/components/InfluencerActions";
import { MemoSection } from "@/common/components/Panel/MemoSection";
import type { FromListState } from "@/common/components/Panel/PageTitleBar";
import {
  PanelSide,
  PanelSideBody,
  PanelSideHeader,
} from "@/common/components/Panel/PanelSide";
import { LINK_CLASS } from "@/common/components/Panel/panelStyle";
import type { InfluencerModalKind } from "@/features/influencerMember/components/InfluencerActionModals";
import { InfluencerContact } from "@/features/influencerMember/components/InfluencerContact";
import { InfluencerHandling } from "@/features/influencerMember/components/InfluencerHandling";
import { INFLUENCER_MEMO_PLACEHOLDER } from "@/features/influencerMember/constants/copy";
import { INFLUENCER_MEMBER_LIST_PATH } from "@/features/influencerMember/constants/params";
import {
  useInfluencerMemberActions,
  useInfluencerMemos,
  useInfluencerOverview,
} from "@/features/influencerMember/hooks/useInfluencerMember";
import type { AdminCreatorDetail } from "@/features/influencerMember/types";
import {
  creatorName,
  creatorStatus,
  summaryTasks,
} from "@/features/influencerMember/utils/view";
import { MemberStatusText } from "@/features/memberShared/components/panel/memberCells";
import { FactSection } from "@/features/memberShared/components/panel/MemberSections";
import { MemberTaskSection } from "@/features/memberShared/components/panel/MemberTasks";
import { SellingGroupBuySection } from "@/features/memberShared/components/panel/SellingGroupBuySection";
import { useMemberGroupBuys } from "@/features/memberShared/hooks/useMemberRelated";
import { eventDate, won } from "@/features/memberShared/utils/format";
import { Link, useLocation } from "react-router-dom";

/** 「일반과세자」 · 「간이과세자」 · 「비사업자」 — 과세유형을 아직 모르면 「사업자」 */
function businessText({ business }: AdminCreatorDetail) {
  const { businessType, taxType } = business;
  if (businessType === "INDIVIDUAL") return "비사업자";
  if (taxType) return taxType === "GENERAL" ? "일반과세자" : "간이과세자";
  return businessType === "BUSINESS" ? "사업자" : null;
}

/** 인플루언서 목록의 오른쪽 요약(시안 16 rev.12 · 420px) */
export function InfluencerSummary(props: {
  detail: AdminCreatorDetail;
  keyword: string;
  onOpen: (kind: InfluencerModalKind) => void;
}) {
  const { detail, keyword, onOpen } = props;
  const { search } = useLocation();
  const { creatorId, basic } = detail;

  const name = creatorName(detail);
  const status = creatorStatus(detail);
  const isWithdrawn = status === "WITHDRAWN";
  const memos = useInfluencerMemos(creatorId);
  const memoTotal = memos.data?.total ?? 0;
  const { createMemo } = useInfluencerMemberActions(creatorId);
  const operations = useInfluencerOverview(creatorId).data?.operations;
  const sellingCount = operations?.sellingGroupBuyCount ?? 0;
  const groupBuys = useMemberGroupBuys(
    sellingCount > 0 ? { side: "creator", id: creatorId, name } : null
  );
  const tasks = summaryTasks(detail);

  return (
    <PanelSide>
      <PanelSideHeader
        title={name}
        meta={
          <>
            <MemberStatusText status={status} isStrong />
            {[detail.memberNo, businessText(detail)]
              .filter(Boolean)
              .map((text) => ` · ${text}`)}
          </>
        }
        action={
          <Link
            to={`${INFLUENCER_MEMBER_LIST_PATH}/${creatorId}`}
            state={{ listSearch: search } satisfies FromListState}
            className={LINK_CLASS}
          >
            상세 보기 ↗
          </Link>
        }
      />
      <PanelSideBody key={creatorId}>
        <InfluencerHandling
          detail={detail}
          connectedCount={operations?.connectedBrandCount}
        />
        {!isWithdrawn && (
          <InfluencerContact detail={detail} keyword={keyword} />
        )}
        {(!isWithdrawn || memoTotal > 0) && (
          <MemoSection
            memos={memos.data?.content ?? []}
            total={memoTotal}
            placeholder={INFLUENCER_MEMO_PLACEHOLDER}
            onCreate={isWithdrawn ? undefined : createMemo.mutateAsync}
          />
        )}
        <MemberTaskSection title="처리할 일" tasks={tasks.operator} />
        <MemberTaskSection
          title="인플루언서가 할 일"
          tasks={tasks.counterpart}
        />
        <SellingGroupBuySection
          side="creator"
          total={sellingCount}
          items={groupBuys.data?.items}
          isError={groupBuys.isError}
        />
        <FactSection
          facts={[
            { label: "가입일", value: eventDate(basic.joinedAt) },
            {
              label: "연결 브랜드",
              value: operations
                ? `${operations.connectedBrandCount.toLocaleString()}곳`
                : "–",
            },
            {
              label: "지급 전 리워드",
              value: operations ? won(operations.rewardInProgressAmount) : "–",
            },
            {
              label: "지급한 리워드",
              value: operations ? won(operations.paidRewardAmount) : "–",
            },
          ]}
        />
      </PanelSideBody>
      <InfluencerActions detail={detail} onOpen={onOpen} />
    </PanelSide>
  );
}
