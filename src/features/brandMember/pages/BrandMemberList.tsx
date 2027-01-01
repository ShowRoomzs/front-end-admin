import { useListUrlState } from "@/common/hooks/useListUrlState";
import {
  BrandActionModals,
  type BrandModalKind,
} from "@/features/brandMember/components/BrandActionModals";
import { BrandSummary } from "@/features/brandMember/components/BrandSummary";
import { brandColumns } from "@/features/brandMember/constants/columns";
import {
  BRAND_LIST_DEFAULTS,
  BRAND_SORT_OPTIONS,
} from "@/features/brandMember/constants/params";
import {
  useGetBrandMemberDetail,
  useGetBrandMemberList,
} from "@/features/brandMember/hooks/useBrandMember";
import { adminBrandService } from "@/features/brandMember/services/adminBrandService";
import type { AdminBrandListItem } from "@/features/brandMember/types";
import {
  MemberListLayout,
  MemberSummaryEmpty,
} from "@/features/memberShared/components/panel/MemberListLayout";
import { memberTabs } from "@/features/memberShared/utils/memberTabs";
import { openNextTarget } from "@/features/memberShared/utils/openNextTarget";
import { useMemo, useState } from "react";

const NO_ROWS: Array<AdminBrandListItem> = [];
const rowKey = (row: AdminBrandListItem) => row.marketId;

/** 브랜드 목록(시안 14 rev.11) — 왼쪽 목록에서 고르고 오른쪽 요약에서 탈퇴 · 정지 해제까지 처리한다 */
export default function BrandMemberList() {
  const { params, selectedParam, setParams, select } =
    useListUrlState(BRAND_LIST_DEFAULTS);
  const list = useGetBrandMemberList(params);
  const rows = list.data?.content ?? NO_ROWS;
  const columns = useMemo(
    () => brandColumns(params.sort, params.keyword),
    [params.sort, params.keyword]
  );

  // 고른 줄이 주소에 없으면 첫 줄 — 다른 화면에서 온 브랜드는 이 쪽에 없어도 오른쪽에 연다
  const selectedId = selectedParam ?? rows[0]?.marketId ?? null;
  const brand = useGetBrandMemberDetail(selectedId);
  const detail = brand.data;
  const [modal, setModal] = useState<BrandModalKind | null>(null);

  const handleDone = (kind: BrandModalKind) => {
    if (!detail) return;
    if (kind === "approve" || kind === "reject") {
      openNextTarget({
        tab: "WITHDRAWAL_PENDING",
        doneId: detail.marketId,
        rows,
        rowKey,
        isTarget: (row) => row.listStatus === "WITHDRAWAL_PENDING",
        fetchTab: (tab) =>
          adminBrandService.getList({
            ...BRAND_LIST_DEFAULTS,
            tab,
          }),
        select,
        setParams,
      });
    } else {
      // 탭 조건에서 벗어난 브랜드는 목록에서 빠지므로 첫 줄로, 전체에서는 그대로 둔다
      select(params.tab === "ALL" ? detail.marketId : null);
    }
  };

  return (
    <>
      <MemberListLayout
        title="브랜드"
        searchPlaceholder="브랜드명 · 번호 · 담당자 · 연락처 · 사업자번호"
        searchHint="입점 심사 중인 브랜드는 「브랜드 입점 신청」에서 찾습니다"
        params={params}
        onChangeParams={setParams}
        tabs={memberTabs(list.data?.summary)}
        sortOptions={BRAND_SORT_OPTIONS}
        columns={columns}
        rows={rows}
        rowKey={rowKey}
        selectedKey={selectedId}
        onSelect={select}
        query={list}
        totalPages={list.data?.pageInfo.totalPages ?? 1}
      >
        {detail ? (
          <BrandSummary
            detail={detail}
            keyword={params.keyword}
            onOpen={setModal}
          />
        ) : (
          <MemberSummaryEmpty
            noun="브랜드"
            isLoading={list.isPending || brand.isLoading}
            isError={brand.isError}
            onRetry={brand.refetch}
          />
        )}
      </MemberListLayout>
      {detail && (
        <BrandActionModals
          detail={detail}
          modal={modal}
          onClose={() => setModal(null)}
          onDone={handleDone}
        />
      )}
    </>
  );
}
