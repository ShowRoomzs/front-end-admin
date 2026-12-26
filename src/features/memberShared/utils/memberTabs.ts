import type { PanelTab } from "@/common/components/Panel/PanelToolbar";
import type {
  MemberListSummary,
  MemberListTab,
} from "@/features/memberShared/types";

/** 목록 탭 — 처리할 것(탈퇴 대기 · 정지)을 앞에 둔다(시안 14 · 16) */
export function memberTabs(
  summary: MemberListSummary | undefined
): Array<PanelTab<MemberListTab>> {
  return [
    { value: "ALL", label: "전체", count: summary?.total },
    {
      value: "WITHDRAWAL_PENDING",
      label: "탈퇴 대기",
      count: summary?.withdrawalPending,
    },
    { value: "SUSPENDED", label: "정지", count: summary?.suspended },
    { value: "ACTIVE", label: "활성", count: summary?.active },
    { value: "WITHDRAWN", label: "탈퇴", count: summary?.withdrawn },
  ];
}
