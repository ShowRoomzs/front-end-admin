import { useListUrlState } from "@/common/hooks/useListUrlState";
import { ConsumerActionModals } from "@/features/consumer/components/ConsumerActionModals";
import { ConsumerSummary } from "@/features/consumer/components/ConsumerSummary";
import { consumerColumns } from "@/features/consumer/constants/columns";
import {
  CONSUMER_LIST_DEFAULTS,
  CONSUMER_SORT_OPTIONS,
} from "@/features/consumer/constants/params";
import { useConsumerDetail } from "@/features/consumer/hooks/useConsumerDetail";
import { useGetConsumerList } from "@/features/consumer/hooks/useGetConsumerList";
import { consumerService } from "@/features/consumer/services/consumerService";
import type {
  ConsumerListItem,
  ConsumerTab,
} from "@/features/consumer/types/consumer";
import {
  MemberListLayout,
  MemberSummaryEmpty,
} from "@/features/memberShared/components/panel/MemberListLayout";
import { openNextTarget } from "@/features/memberShared/utils/openNextTarget";
import { useMemo, useState } from "react";

const NO_ROWS: Array<ConsumerListItem> = [];
const rowKey = (row: ConsumerListItem) => row.userId;

/** 소비자 목록(시안 12 rev.3) — 전화나 문의가 왔을 때 소비자를 찾고 오른쪽에서 무엇이 멈춰 있는지 본다 */
export default function ConsumerManagement() {
  const { params, selectedParam, setParams, select } = useListUrlState(
    CONSUMER_LIST_DEFAULTS
  );
  const { sort, keyword } = params;
  const list = useGetConsumerList(params);
  const rows = list.data?.content ?? NO_ROWS;
  const summary = list.data?.summary;

  // 고른 줄이 주소에 없으면 첫 줄 — 다른 화면에서 온 소비자는 이 쪽에 없어도 오른쪽에 연다
  const selectedId = selectedParam ?? rows[0]?.userId ?? null;
  const consumer = useConsumerDetail(selectedId);
  const detail = consumer.data;
  const [isReleasing, setIsReleasing] = useState(false);
  const columns = useMemo(
    () => consumerColumns(sort, keyword),
    [sort, keyword]
  );

  // 정지를 해제하면 남은 정지 소비자를 바로 연다
  const handleReleased = () => {
    if (!detail) return;
    openNextTarget<ConsumerListItem, ConsumerTab>({
      tab: "SUSPENDED",
      doneId: detail.userId,
      rows,
      rowKey,
      isTarget: (row) => row.status === "SUSPENDED",
      fetchTab: (tab) =>
        consumerService.getConsumerList({ ...CONSUMER_LIST_DEFAULTS, tab }),
      select,
      setParams,
    });
  };

  return (
    <>
      <MemberListLayout
        title="소비자"
        // 이름 · 주문번호 · 휴대폰 전체 번호는 서버가 아직 찾지 못한다(AF-15 · 49)
        searchPlaceholder="회원번호 · 닉네임 · 휴대폰 뒤 4자리"
        searchHint="이름과 주문번호로 찾기는 준비 중입니다"
        params={params}
        onChangeParams={setParams}
        tabs={[
          { value: "ALL", label: "전체", count: summary?.total },
          { value: "SUSPENDED", label: "정지", count: summary?.suspended },
          { value: "ACTIVE", label: "활성", count: summary?.active },
          { value: "WITHDRAWN", label: "탈퇴", count: summary?.withdrawn },
        ]}
        sortOptions={CONSUMER_SORT_OPTIONS}
        columns={columns}
        rows={rows}
        rowKey={rowKey}
        selectedKey={selectedId}
        onSelect={select}
        query={list}
        totalPages={list.data?.pageInfo.totalPages ?? 1}
      >
        {detail ? (
          <ConsumerSummary
            detail={detail}
            keyword={keyword}
            onRelease={() => setIsReleasing(true)}
          />
        ) : (
          <MemberSummaryEmpty
            noun="소비자"
            isLoading={list.isPending || consumer.isLoading}
            isError={consumer.isError}
            onRetry={consumer.refetch}
          />
        )}
      </MemberListLayout>
      {detail && (
        <ConsumerActionModals
          detail={detail}
          modal={isReleasing ? "release" : null}
          onClose={() => setIsReleasing(false)}
          onDone={handleReleased}
        />
      )}
    </>
  );
}
