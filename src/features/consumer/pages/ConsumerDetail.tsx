import { usePageSubtitle } from "@/common/components/MainLayout/usePageSubtitle";
import { CopyButton } from "@/common/components/Panel/CopyButton";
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
  ConsumerActionModals,
  type ConsumerModalKind,
} from "@/features/consumer/components/ConsumerActionModals";
import { ConsumerHandling } from "@/features/consumer/components/ConsumerHandling";
import { ConsumerIdentity } from "@/features/consumer/components/ConsumerIdentity";
import { ConsumerInfo } from "@/features/consumer/components/ConsumerInfo";
import { ConsumerStats } from "@/features/consumer/components/ConsumerStats";
import { CONSUMER_MEMO_PLACEHOLDER } from "@/features/consumer/constants/copy";
import { CONSUMER_LIST_PATH } from "@/features/consumer/constants/detail";
import {
  useConsumerDetail,
  useConsumerDetailMutations,
  useConsumerHistories,
  useConsumerMemos,
  useConsumerOpenClaims,
} from "@/features/consumer/hooks/useConsumerDetail";
import type {
  ConsumerDetail as ConsumerDetailData,
  ConsumerDetailLinkState,
} from "@/features/consumer/types/consumerDetail";
import {
  consumerHistoryEntry,
  consumerStatus,
  consumerTasks,
} from "@/features/consumer/utils/view";
import { MemberStatusText } from "@/features/memberShared/components/panel/memberCells";
import { MemberDetailPlaceholder } from "@/features/memberShared/components/panel/MemberDetailPlaceholder";
import { MemberTaskSection } from "@/features/memberShared/components/panel/MemberTasks";
import { eventDate } from "@/features/memberShared/utils/format";
import { useState } from "react";
import { useLocation, useParams } from "react-router-dom";

/** 오른쪽 칸 — 이용 정지 → 할 일 → 본인확인 정보 → 메모 → 처리 이력, 맨 아래 계정 관리 */
function ConsumerSide(props: {
  detail: ConsumerDetailData;
  onOpen: (kind: ConsumerModalKind) => void;
}) {
  const { detail, onOpen } = props;
  const isWithdrawn = detail.status === "WITHDRAWN";
  const memos = useConsumerMemos(detail);
  const histories = useConsumerHistories(detail);
  const tasks = consumerTasks(detail, useConsumerOpenClaims(detail));
  const { createMemo, updateMemo, deleteMemo } = useConsumerDetailMutations(
    detail.userId
  );

  return (
    <PanelSide>
      <PanelSideBody>
        <ConsumerHandling
          detail={detail}
          isFull
          onRelease={() => onOpen("release")}
        />
        {!isWithdrawn && (
          <>
            <MemberTaskSection title="운영팀이 할 일" tasks={tasks.operator} />
            <MemberTaskSection
              title="브랜드가 할 일"
              tasks={tasks.counterpart}
            />
            <ConsumerIdentity detail={detail} />
          </>
        )}
        {(!isWithdrawn || memos.total > 0) && (
          <MemoSection
            memos={memos.content}
            total={memos.total}
            placeholder={CONSUMER_MEMO_PLACEHOLDER}
            onCreate={isWithdrawn ? undefined : createMemo.mutateAsync}
            onUpdate={(memoId, content) =>
              updateMemo.mutateAsync({ memoId, content })
            }
            onDelete={deleteMemo.mutateAsync}
          />
        )}
        <HistorySection
          items={histories.items.map(consumerHistoryEntry)}
          total={histories.total}
          onLoadMore={histories.onLoadMore}
        />
      </PanelSideBody>
      {detail.statusCard.actions.canSuspend && (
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

/** 소비자 상세(시안 13 rev.15) — 왼쪽 숫자 3개와 목록 · 정보, 오른쪽 정지 · 할 일 · 본인확인 · 메모 · 이력 */
export default function ConsumerDetail() {
  const userId = Number(useParams().userId);
  const linkState = useLocation().state as ConsumerDetailLinkState | null;
  const { data: detail, isLoading, refetch } = useConsumerDetail(userId);
  const [modal, setModal] = useState<ConsumerModalKind | null>(null);
  usePageSubtitle(detail ? `소비자 / ${detail.nickname}` : "소비자");

  if (!detail) {
    return (
      <MemberDetailPlaceholder
        noun="소비자"
        listPath={CONSUMER_LIST_PATH}
        isLoading={isLoading}
        onRetry={refetch}
      />
    );
  }

  return (
    <>
      <DetailTitleBar
        title={detail.nickname}
        listPath={CONSUMER_LIST_PATH}
        backLabel="소비자 목록으로"
        meta={
          <>
            <MemberStatusText status={consumerStatus(detail.status)} isStrong />{" "}
            · {detail.memberNo}
            <CopyButton text={detail.memberNo} /> ·{" "}
            {eventDate(detail.createdAt)} 가입
          </>
        }
      />
      {/* 연 개인정보와 남은 시간이 다음 소비자로 넘어가지 않게 소비자마다 새로 그린다 */}
      <SplitPanel key={userId} sideWidth={380}>
        <PanelMain>
          <ConsumerStats detail={detail} initialStat={linkState?.stat} />
          <ConsumerInfo detail={detail} />
        </PanelMain>
        <ConsumerSide detail={detail} onOpen={setModal} />
      </SplitPanel>
      <ConsumerActionModals
        detail={detail}
        modal={modal}
        onClose={() => setModal(null)}
      />
    </>
  );
}
