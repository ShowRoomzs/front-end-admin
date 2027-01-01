import { useListUrlState } from "@/common/hooks/useListUrlState";
import {
  InfluencerActionModals,
  type InfluencerModalKind,
} from "@/features/influencerMember/components/InfluencerActionModals";
import { InfluencerSummary } from "@/features/influencerMember/components/InfluencerSummary";
import { influencerColumns } from "@/features/influencerMember/constants/columns";
import {
  INFLUENCER_LIST_DEFAULTS,
  INFLUENCER_SORT_OPTIONS,
} from "@/features/influencerMember/constants/params";
import {
  useGetInfluencerMemberDetail,
  useGetInfluencerMemberList,
} from "@/features/influencerMember/hooks/useInfluencerMember";
import { adminCreatorService } from "@/features/influencerMember/services/adminCreatorService";
import type { AdminCreatorListItem } from "@/features/influencerMember/types";
import {
  MemberListLayout,
  MemberSummaryEmpty,
} from "@/features/memberShared/components/panel/MemberListLayout";
import { memberTabs } from "@/features/memberShared/utils/memberTabs";
import { openNextTarget } from "@/features/memberShared/utils/openNextTarget";
import { useMemo, useState } from "react";

const NO_ROWS: Array<AdminCreatorListItem> = [];
const rowKey = (row: AdminCreatorListItem) => row.creatorId;

/** 인플루언서 목록(시안 16 rev.12) — 왼쪽 목록에서 고르고 오른쪽 요약에서 탈퇴 · 정지 해제까지 처리한다 */
export default function InfluencerMemberList() {
  const { params, selectedParam, setParams, select } = useListUrlState(
    INFLUENCER_LIST_DEFAULTS
  );
  const list = useGetInfluencerMemberList(params);
  const rows = list.data?.content ?? NO_ROWS;
  const columns = useMemo(
    () => influencerColumns(params.sort, params.keyword),
    [params.sort, params.keyword]
  );

  // 고른 줄이 주소에 없으면 첫 줄 — 다른 화면에서 온 인플루언서는 이 쪽에 없어도 오른쪽에 연다
  const selectedId = selectedParam ?? rows[0]?.creatorId ?? null;
  const creator = useGetInfluencerMemberDetail(selectedId);
  const detail = creator.data;
  const [modal, setModal] = useState<InfluencerModalKind | null>(null);

  const handleDone = (kind: InfluencerModalKind) => {
    if (!detail) return;
    if (kind === "approve" || kind === "reject") {
      openNextTarget({
        tab: "WITHDRAWAL_PENDING",
        doneId: detail.creatorId,
        rows,
        rowKey,
        isTarget: (row) => row.listStatus === "WITHDRAWAL_PENDING",
        fetchTab: (tab) =>
          adminCreatorService.getList({
            ...INFLUENCER_LIST_DEFAULTS,
            tab,
          }),
        select,
        setParams,
      });
    } else {
      // 탭 조건에서 벗어난 인플루언서는 목록에서 빠지므로 첫 줄로, 전체에서는 그대로 둔다
      select(params.tab === "ALL" ? detail.creatorId : null);
    }
  };

  return (
    <>
      <MemberListLayout
        title="인플루언서"
        searchPlaceholder="쇼룸명 · 번호 · 이름 · 연락처 · 이메일 · 인스타그램"
        searchHint="입점 심사 중인 인플루언서는 「인플루언서 입점 신청」에서 찾습니다"
        params={params}
        onChangeParams={setParams}
        tabs={memberTabs(list.data?.summary)}
        sortOptions={INFLUENCER_SORT_OPTIONS}
        columns={columns}
        rows={rows}
        rowKey={rowKey}
        selectedKey={selectedId}
        onSelect={select}
        query={list}
        totalPages={list.data?.pageInfo.totalPages ?? 1}
      >
        {detail ? (
          <InfluencerSummary
            detail={detail}
            keyword={params.keyword}
            onOpen={setModal}
          />
        ) : (
          <MemberSummaryEmpty
            noun="인플루언서"
            isLoading={list.isPending || creator.isLoading}
            isError={creator.isError}
            onRetry={creator.refetch}
          />
        )}
      </MemberListLayout>
      {detail && (
        <InfluencerActionModals
          detail={detail}
          modal={modal}
          onClose={() => setModal(null)}
          onDone={handleDone}
        />
      )}
    </>
  );
}
