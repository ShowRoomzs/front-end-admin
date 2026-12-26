import type { MenuConfig, MenuItem } from "@/common/types";
import type {
  AdminBadges,
  AdminHomeTodoRow,
  TodoMenu,
} from "@/features/home/types";

/*
  사이드바 배지를 `GET /v1/admin/badges` 한 번으로 채운다(1017 설계서 6-0 ① — 홈 할 일과 같은 계산이라
  「할 일 합계 = 배지 합」이 어긋나지 않는다). MainLayout이 메뉴별 `/summary` 여러 개 대신 이 함수를 쓴다.

  - 그룹 숫자(`badge`) = 할 일 건수. 0이면 숨긴다(undefined). 빨강 여부는 withUrgentMenus가 정한다.
  - 하위 회색 숫자(`count`) = 입점 하위는 대기 건수, CS 1:1 문의 = 답변 대기, 상품 문의 = 삭제 요청(cs.productInquiryDeleteRequests — 할 일 · 그룹 배지 밖),
    일반 게시물 = 신고 · 이의 대기,
    소통 스레드 = 안 읽은 메시지(할 일이 아니라 그룹 배지에는 더하지 않는다 — 서버 posts.total 규칙).
  - 거래 관리 하위(반품·교환 · 환불 · 예외)는 서버가 나눠 주지 않는다 — 호출부가 기존 요약 값을 그대로 둔다.
*/

const badgeOf = (value: number) => (value > 0 ? value : undefined);

type Patch = { badge?: number; counts?: Record<string, number | undefined> };

function patchesOf(badges: AdminBadges): Record<string, Patch> {
  return {
    onboarding: {
      badge: badgeOf(badges.onboarding.total),
      counts: {
        "onboarding-brand": badgeOf(badges.onboarding.brand),
        "onboarding-influencer": badgeOf(badges.onboarding.creator),
        "onboarding-change-request": badgeOf(badges.onboarding.changeRequests),
      },
    },
    // 하위 숫자는 회원 수가 아니라 탈퇴 승인을 기다리는 수다 — 서버가 브랜드 · 인플루언서를 나눠 줄 때까지(AF-34) 비운다
    member: { badge: badgeOf(badges.members.todo) },
    contract: { badge: badgeOf(badges.contracts) },
    "group-buy": { badge: badgeOf(badges.groupBuys) },
    transaction: { badge: badgeOf(badges.transactions) },
    settlement: { badge: badgeOf(badges.settlements) },
    "cs-content": {
      badge: badgeOf(badges.cs.total),
      counts: {
        "cs-inquiry": badgeOf(badges.cs.inquiries),
        // 할 일이 아니라 하위 숫자로만 — 그룹 배지(cs.total)에 들지 않는다(rev.8 ②)
        "cs-product-inquiry": badgeOf(badges.cs.productInquiryDeleteRequests),
      },
    },
    monitoring: {
      badge: badgeOf(badges.posts.total),
      counts: {
        "monitoring-post": badgeOf(badges.posts.general),
        "monitoring-thread": badgeOf(badges.posts.threads),
      },
    },
  };
}

function applyPatch(group: MenuItem, patch: Patch | undefined): MenuItem {
  if (!patch) return group;
  const counts = patch.counts;
  return {
    ...group,
    badge: patch.badge,
    children: group.children?.map((child) =>
      counts && child.id in counts
        ? { ...child, count: counts[child.id] }
        : child
    ),
  };
}

/** 배지 응답이 없으면(로딩 · 실패) 메뉴를 그대로 돌려준다 — 호출부의 기존 값이 남는다 */
export function withAdminBadges<T extends MenuConfig>(
  menus: Array<T>,
  badges: AdminBadges | undefined
): Array<T> {
  if (!badges) return menus;
  const patches = patchesOf(badges);
  return menus.map((menu) => ({
    ...menu,
    groups: menu.groups.map((group) => applyPatch(group, patches[group.id])),
  }));
}

const TODO_MENU_GROUP_ID: Record<TodoMenu, string> = {
  ONBOARDING: "onboarding",
  MEMBERS: "member",
  CONTRACTS: "contract",
  GROUP_BUYS: "group-buy",
  TRANSACTIONS: "transaction",
  SETTLEMENTS: "settlement",
  CS: "cs-content",
  POSTS: "monitoring",
};

/**
 * 실패(FAILED)나 기한을 넘긴 일(OVERDUE)이 있는 메뉴에 급함 표시를 단다.
 * 배지 응답에는 급한 정도가 없어(AI-22) 같은 큐 계산인 홈 할 일 행에서 읽는다.
 */
export function withUrgentMenus<T extends MenuConfig>(
  menus: Array<T>,
  rows: Array<AdminHomeTodoRow> | undefined
): Array<T> {
  const urgentIds = new Set(
    (rows ?? [])
      .filter((row) => row.urgency === "FAILED" || row.urgency === "OVERDUE")
      .map((row) => TODO_MENU_GROUP_ID[row.menu as TodoMenu])
  );
  if (urgentIds.size === 0) return menus;
  return menus.map((menu) => ({
    ...menu,
    groups: menu.groups.map((group) =>
      urgentIds.has(group.id) ? { ...group, urgent: true } : group
    ),
  }));
}
