import { usePageSubtitle } from "@/common/components/MainLayout/usePageSubtitle";
import { HistorySection } from "@/common/components/Panel/HistorySection";
import { MemoSection } from "@/common/components/Panel/MemoSection";
import { DetailTitleBar } from "@/common/components/Panel/PageTitleBar";
import {
  PanelFooterRow,
  PanelSide,
  PanelSideBody,
} from "@/common/components/Panel/PanelSide";
import { PANEL_BTN } from "@/common/components/Panel/panelStyle";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import {
  BrandActionModals,
  type BrandModalKind,
} from "@/features/brandMember/components/BrandActionModals";
import { BrandHandling } from "@/features/brandMember/components/BrandHandling";
import { BrandInfo } from "@/features/brandMember/components/BrandInfo";
import { BrandStats } from "@/features/brandMember/components/BrandStats";
import { BRAND_MEMO_PLACEHOLDER } from "@/features/brandMember/constants/copy";
import { BRAND_MEMBER_LIST_PATH } from "@/features/brandMember/constants/params";
import {
  useBrandHistories,
  useBrandMemberActions,
  useBrandMemos,
  useGetBrandMemberDetail,
} from "@/features/brandMember/hooks/useBrandMember";
import type { AdminBrandDetail } from "@/features/brandMember/types";
import {
  brandHistoryEntry,
  brandStatus,
} from "@/features/brandMember/utils/view";
import { MemberStatusText } from "@/features/memberShared/components/panel/memberCells";
import { MemberDetailPlaceholder } from "@/features/memberShared/components/panel/MemberDetailPlaceholder";
import {
  ChannelRow,
  ContactSection,
} from "@/features/memberShared/components/panel/MemberSections";
import { threadPath } from "@/features/memberShared/constants/params";
import { eventDate } from "@/features/memberShared/utils/format";
import { useState } from "react";
import { useParams } from "react-router-dom";

/** 오른쪽 칸 — 처리 → 담당자 → 메모 → 처리 이력, 맨 아래 계정 관리 */
function BrandSide(props: {
  detail: AdminBrandDetail;
  onOpen: (kind: BrandModalKind) => void;
}) {
  const { detail, onOpen } = props;
  const { basicInfo, operatorThread, rail } = detail;
  const isWithdrawn = detail.memberStatus === "WITHDRAWN";
  const { memos, total } = useBrandMemos(detail);
  const histories = useBrandHistories(detail);
  const { createMemo, updateMemo, deleteMemo } = useBrandMemberActions(
    detail.marketId
  );

  return (
    <PanelSide>
      <PanelSideBody>
        <BrandHandling detail={detail} isFull onOpen={onOpen} />
        {!isWithdrawn && (
          <ContactSection
            title="담당자"
            name={basicInfo.managerName}
            lastLoginAt={rail.currentStatus.lastLoginAt}
            phone={basicInfo.managerContact}
            email={basicInfo.email}
          >
            {operatorThread && (
              <ChannelRow
                to={threadPath(operatorThread.threadId)}
                lastMessageAt={operatorThread.lastMessageAt}
                unread={operatorThread.unreadByOperator}
              />
            )}
          </ContactSection>
        )}
        {(!isWithdrawn || total > 0) && (
          <MemoSection
            memos={memos}
            total={total}
            placeholder={BRAND_MEMO_PLACEHOLDER}
            onCreate={isWithdrawn ? undefined : createMemo.mutateAsync}
            onUpdate={(memoId, content) =>
              updateMemo.mutateAsync({ memoId, content })
            }
            onDelete={deleteMemo.mutateAsync}
          />
        )}
        <HistorySection
          items={histories.items.map(brandHistoryEntry)}
          total={histories.total}
          onLoadMore={histories.onLoadMore}
        />
      </PanelSideBody>
      {rail.currentStatus.actions.canSuspend && (
        <PanelFooterRow label="계정 관리">
          <button
            type="button"
            className={PANEL_BTN}
            onClick={() => onOpen("suspend")}
          >
            이용 정지
          </button>
        </PanelFooterRow>
      )}
    </PanelSide>
  );
}

/** 브랜드 상세(시안 15 rev.11) — 왼쪽 숫자 5개와 목록 · 정보, 오른쪽 처리 · 담당자 · 메모 · 이력 */
export default function BrandMemberDetail() {
  const marketId = Number(useParams().marketId);
  const {
    data: detail,
    isLoading,
    refetch,
  } = useGetBrandMemberDetail(marketId);
  const [modal, setModal] = useState<BrandModalKind | null>(null);
  usePageSubtitle(detail ? `브랜드 / ${detail.brandName}` : "브랜드");

  if (!detail) {
    return (
      <MemberDetailPlaceholder
        noun="브랜드"
        listPath={BRAND_MEMBER_LIST_PATH}
        isLoading={isLoading}
        onRetry={refetch}
      />
    );
  }

  const { joinedAt, approvedAt } = detail.basicInfo;

  return (
    <>
      <DetailTitleBar
        title={detail.brandName}
        listPath={BRAND_MEMBER_LIST_PATH}
        backLabel="브랜드 목록으로"
        meta={
          <>
            <MemberStatusText status={brandStatus(detail)} isStrong />
            {[
              detail.brandNo,
              joinedAt && `${eventDate(joinedAt)} 가입`,
              approvedAt && `${eventDate(approvedAt)} 입점 승인`,
            ]
              .filter(Boolean)
              .map((text) => ` · ${text}`)}
          </>
        }
      />
      <SplitPanel key={detail.marketId} sideWidth={380}>
        <PanelMain>
          <BrandStats detail={detail} />
          <BrandInfo detail={detail} />
        </PanelMain>
        <BrandSide detail={detail} onOpen={setModal} />
      </SplitPanel>
      <BrandActionModals
        detail={detail}
        modal={modal}
        onClose={() => setModal(null)}
      />
    </>
  );
}
