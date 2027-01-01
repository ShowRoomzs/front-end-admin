import { MemoSection } from "@/common/components/Panel/MemoSection";
import type { FromListState } from "@/common/components/Panel/PageTitleBar";
import {
  PanelSide,
  PanelSideBody,
  PanelSideHeader,
} from "@/common/components/Panel/PanelSide";
import { LINK_CLASS } from "@/common/components/Panel/panelStyle";
import type { BrandModalKind } from "@/features/brandMember/components/BrandActionModals";
import { BrandActions } from "@/features/brandMember/components/BrandActions";
import { BrandHandling } from "@/features/brandMember/components/BrandHandling";
import { BRAND_MEMO_PLACEHOLDER } from "@/features/brandMember/constants/copy";
import { BRAND_MEMBER_LIST_PATH } from "@/features/brandMember/constants/params";
import {
  useBrandMemberActions,
  useBrandMemos,
} from "@/features/brandMember/hooks/useBrandMember";
import type { AdminBrandDetail } from "@/features/brandMember/types";
import { brandStatus, brandTasks } from "@/features/brandMember/utils/view";
import { MemberStatusText } from "@/features/memberShared/components/panel/memberCells";
import {
  ContactSection,
  FactSection,
} from "@/features/memberShared/components/panel/MemberSections";
import { MemberTaskSection } from "@/features/memberShared/components/panel/MemberTasks";
import { SellingGroupBuySection } from "@/features/memberShared/components/panel/SellingGroupBuySection";
import { useMemberGroupBuys } from "@/features/memberShared/hooks/useMemberRelated";
import { eventDate, won } from "@/features/memberShared/utils/format";
import { Link, useLocation } from "react-router-dom";

/** 브랜드 목록의 오른쪽 요약(시안 14 rev.11 · 420px) */
export function BrandSummary(props: {
  detail: AdminBrandDetail;
  keyword: string;
  onOpen: (kind: BrandModalKind) => void;
}) {
  const { detail, keyword, onOpen } = props;
  const { search } = useLocation();
  const { marketId, brandName, basicInfo, businessInfo, operations } = detail;

  const status = brandStatus(detail);
  const isWithdrawn = status === "WITHDRAWN";
  const { memos, total } = useBrandMemos(detail);
  const { createMemo } = useBrandMemberActions(marketId);
  const tasks = brandTasks(detail);
  const activeCount = operations.activeGroupBuyCount;
  const groupBuys = useMemberGroupBuys(
    activeCount > 0 ? { side: "brand", id: marketId, name: brandName } : null
  );

  return (
    <PanelSide>
      <PanelSideHeader
        title={brandName}
        meta={
          <>
            <MemberStatusText status={status} isStrong />
            {[
              detail.brandNo,
              businessInfo.businessType,
              businessInfo.businessRegistrationNumber,
            ]
              .filter(Boolean)
              .map((text) => ` · ${text}`)}
          </>
        }
        action={
          <Link
            to={`${BRAND_MEMBER_LIST_PATH}/${marketId}`}
            state={{ listSearch: search } satisfies FromListState}
            className={LINK_CLASS}
          >
            상세 보기 ↗
          </Link>
        }
      />
      <PanelSideBody key={marketId}>
        <BrandHandling detail={detail} />
        {!isWithdrawn && (
          <ContactSection
            title="담당자"
            name={basicInfo.managerName}
            lastLoginAt={detail.rail.currentStatus.lastLoginAt}
            phone={basicInfo.managerContact}
            keyword={keyword}
            email={basicInfo.email}
          />
        )}
        {(!isWithdrawn || total > 0) && (
          <MemoSection
            memos={memos}
            total={total}
            placeholder={BRAND_MEMO_PLACEHOLDER}
            onCreate={isWithdrawn ? undefined : createMemo.mutateAsync}
          />
        )}
        {/* 탈퇴 승인은 맨 위 칸과 맨 아래 버튼에서 처리한다 */}
        <MemberTaskSection
          title="처리할 일"
          tasks={tasks.operator.filter((task) => task.to)}
        />
        <MemberTaskSection title="브랜드가 할 일" tasks={tasks.counterpart} />
        <SellingGroupBuySection
          side="brand"
          total={activeCount}
          items={groupBuys.data?.items}
          isError={groupBuys.isError}
        />
        <FactSection
          facts={[
            { label: "가입일", value: eventDate(basicInfo.joinedAt) },
            {
              label: "인플루언서",
              value: `${operations.connectedCreatorCount.toLocaleString()}명`,
            },
            {
              label: "미정산액",
              value: won(operations.unsettledAmount),
              sub: operations.payoutHeld && operations.unsettledAmount > 0 && (
                <small className="ml-1 text-[12px] font-semibold text-sz-danger-text">
                  지급 정지
                </small>
              ),
            },
            {
              label: "누적 정산액",
              value: won(operations.settledAmountTotal),
            },
          ]}
        />
      </PanelSideBody>
      <BrandActions detail={detail} onOpen={onOpen} />
    </PanelSide>
  );
}
