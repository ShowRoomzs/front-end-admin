import { ADMIN_MENU } from "@/common/constants";
import { useAdminMe } from "@/common/hooks/useAdminMe";
import type { MenuItem } from "@/common/types";
import { useGetAdminContractSummary } from "@/features/contract/hooks/useAdminContractQueries";
import { contractActionRequiredCount } from "@/features/contract/utils/summary";
import { useGetAdminPostSummary } from "@/features/post/hooks/useAdminPost";
import {
  useGetAdminBadges,
  useGetAdminHome,
} from "@/features/home/hooks/useAdminHome";
import {
  withAdminBadges,
  withUrgentMenus,
} from "@/features/home/utils/sidebarBadges";
import { useGetAdminGroupBuySummary } from "@/features/groupBuy/hooks/useAdminGroupBuy";
import { useGetChangeRequestPendingCount } from "@/features/changeRequest/hooks/useGetChangeRequestPendingCount";
import { useGetCreatorPendingCount } from "@/features/creator/hooks/useGetCreatorPendingCount";
import { useGetInquiryUnansweredCount } from "@/features/inquiry/hooks/useGetInquiryUnansweredCount";
import { useGetSellerPendingCount } from "@/features/seller/hooks/useGetSellerPendingCount";
import { useGetAdminSettlementSummary } from "@/features/settlement/hooks/useAdminSettlement";
import { useGetClaimSummary } from "@/features/claim/hooks/useAdminClaimQueries";
import { useGetExceptionSummary } from "@/features/exception/hooks/useExceptionQueries";
import { useGetRefundSummary } from "@/features/refund/hooks/useAdminRefund";
import {
  getThreadMenuBadge,
  useGetThreadSummary,
} from "@/features/thread/hooks/useGetThreadSummary";
import { useMemo, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../Sidebar";
import Header from "./Header";
import type { ShellOutletContext } from "./usePageSubtitle";

const MENUS = [ADMIN_MENU];
const GROUPS = MENUS.flatMap((menu) => menu.groups);
const ALL_ITEMS = GROUPS.flatMap((group) => group.children ?? [group]);

/**
 * 입점 관리 그룹에 대기 건수를 채워 넣은 메뉴를 만든다.
 * 그룹 뱃지는 브랜드 + 인플루언서 + 변경 요청 합산이고, 하위 메뉴는 각자의 건수를 갖는다.
 */
function withOnboardingCounts(
  menus: Array<typeof ADMIN_MENU>,
  brandPending: number,
  influencerPending: number,
  changeRequestPending: number
) {
  // 0건이면 뱃지 자체를 렌더링하지 않는다(사이드바가 undefined를 그렇게 취급한다)
  const toBadge = (value: number) => (value > 0 ? value : undefined);
  const groupCount = toBadge(
    brandPending + influencerPending + changeRequestPending
  );

  const childCounts: Record<string, number | undefined> = {
    "onboarding-brand": toBadge(brandPending),
    "onboarding-influencer": toBadge(influencerPending),
    "onboarding-change-request": toBadge(changeRequestPending),
  };

  return menus.map((menu) => ({
    ...menu,
    groups: menu.groups.map((group) => {
      if (group.id !== "onboarding") {
        return group;
      }
      return {
        ...group,
        badge: groupCount,
        children: group.children?.map((child) =>
          child.id in childCounts
            ? { ...child, count: childCounts[child.id] }
            : child
        ),
      };
    }),
  }));
}

/**
 * CS·콘텐츠 관리 그룹에 1:1 문의 미답변 건수를 채워 넣는다.
 *
 * 그룹 뱃지 = 1:1 문의 미답변 건수 **그대로**다. 상품 문의 답변대기는 브랜드가 할
 * 일이라 운영자 뱃지에 더하지 않는다 — 더하면 운영자가 손댈 수 없는 숫자가 GNB에
 * 남아 배지가 줄지 않는다(§17-7).
 */
function withCsCounts(
  menus: Array<typeof ADMIN_MENU>,
  inquiryUnanswered: number
) {
  const badge = inquiryUnanswered > 0 ? inquiryUnanswered : undefined;

  return menus.map((menu) => ({
    ...menu,
    groups: menu.groups.map((group) => {
      if (group.id !== "cs-content") {
        return group;
      }
      return {
        ...group,
        badge,
        children: group.children?.map((child) =>
          child.id === "cs-inquiry" ? { ...child, count: badge } : child
        ),
      };
    }),
  }));
}

/**
 * 계약 관리 GNB 뱃지 = 조치 큐 합계(검토 대기 · 공구 생성 대기 · 만료 확인 · 해지 요청 —
 * 재발송 요청은 rev.8 ②로 제외). 목록의 「조치 필요 N건」과 같은 함수로 센다.
 * 단일 메뉴라 하위 count 없이 그룹 뱃지만 채운다.
 */
function withContractCount(
  menus: Array<typeof ADMIN_MENU>,
  actionRequired: number
) {
  const badge = actionRequired > 0 ? actionRequired : undefined;
  return menus.map((menu) => ({
    ...menu,
    groups: menu.groups.map((group) =>
      group.id === "contract" ? { ...group, badge } : group
    ),
  }));
}

/**
 * 공구 관리 GNB 뱃지 = 조치 큐 합계(오픈 승인 · 중단 요청 · 조기 마감 요청 · 소명 검토).
 * 0이면 뱃지를 그리지 않는다.
 */
function withGroupBuyCount(
  menus: Array<typeof ADMIN_MENU>,
  actionRequired: number
) {
  const badge = actionRequired > 0 ? actionRequired : undefined;
  return menus.map((menu) => ({
    ...menu,
    groups: menu.groups.map((group) =>
      group.id === "group-buy" ? { ...group, badge } : group
    ),
  }));
}

/**
 * 정산 관리 GNB 뱃지 = 운영자 조치만(분배 실패 + 차감 미회수 + 세금계산서 대조 대기 + 브랜드 발행 대기).
 * 조정 협의는 다음 차례가 당사자라 세지 않는다(§45-0). 「주민번호 미등록 — 지급 보류」는
 * 결정 노트 기-12로 사라진 사유다.
 * 값은 서버가 센다(`GET /admin/settlements/summary`의 gnbBadge).
 */
function withSettlementCount(
  menus: Array<typeof ADMIN_MENU>,
  actionRequired: number
) {
  const badge = actionRequired > 0 ? actionRequired : undefined;
  return menus.map((menu) => ({
    ...menu,
    groups: menu.groups.map((group) =>
      group.id === "settlement" ? { ...group, badge } : group
    ),
  }));
}

/**
 * 거래 관리 GNB(ui-admin-06c 사이드바 배지) — 하위 메뉴마다 운영자 조치 건수를 회색 카운트로,
 * 묶음 뱃지는 그 합계로 그린다. 주문 조회는 조회 화면이라 세지 않는다.
 * 반품·교환 = 소비자 이의 · 환불 관리 = 집행 대기 + 실패 · 예외 관리 = 처리 지연 + 배송 예외.
 */
function withTransactionCounts(
  menus: Array<typeof ADMIN_MENU>,
  counts: { claim: number; refund: number; exception: number }
) {
  const childCount: Record<string, number> = {
    "transaction-claim": counts.claim,
    "transaction-refund": counts.refund,
    "transaction-exception": counts.exception,
  };
  const total = counts.claim + counts.refund + counts.exception;
  return menus.map((menu) => ({
    ...menu,
    groups: menu.groups.map((group) =>
      group.id === "transaction"
        ? {
            ...group,
            badge: total > 0 ? total : undefined,
            children: group.children?.map((child) => {
              const count = childCount[child.id] ?? 0;
              return count > 0 ? { ...child, count } : child;
            }),
          }
        : group
    ),
  }));
}

/**
 * 게시물·소통 모니터링 GNB(ui-admin-20a 사이드바) — 소통 스레드 = 브랜드 + 인플루언서 1:1 안 읽은 수.
 * 이슈 스레드는 운영자 차례가 없어 세지 않는다. 다른 하위 메뉴는 아직 건수가 없어 묶음 뱃지도 같은 값이다.
 */
function withThreadCount(
  menus: Array<typeof ADMIN_MENU>,
  unread: number | undefined
) {
  return menus.map((menu) => ({
    ...menu,
    groups: menu.groups.map((group) =>
      group.id === "monitoring"
        ? {
            ...group,
            badge: unread,
            children: group.children?.map((child) =>
              child.id === "monitoring-thread"
                ? { ...child, count: unread }
                : child
            ),
          }
        : group
    ),
  }));
}

/**
 * 일반 게시물(ui-admin-11) — 「일반 게시물」 = 운영자 조치 필요(신고 접수 + 이의 심사).
 * 묶음 「게시물·소통 모니터링」 뱃지는 스레드 안 읽은 수에 이 값을 더한다.
 */
function withPostCount(
  menus: Array<typeof ADMIN_MENU>,
  actionRequired: number
) {
  if (actionRequired <= 0) return menus;
  return menus.map((menu) => ({
    ...menu,
    groups: menu.groups.map((group) =>
      group.id === "monitoring"
        ? {
            ...group,
            badge: (Number(group.badge) || 0) + actionRequired,
            children: group.children?.map((child) =>
              child.id === "monitoring-post"
                ? { ...child, count: actionRequired }
                : child
            ),
          }
        : group
    ),
  }));
}

/** 제목 아래 설명 줄이 붙어 화면이 h1을 직접 그리는 목록 */
const SELF_TITLED_PATHS = [
  "/",
  "/contract",
  "/monitoring/posts",
  "/metrics",
  "/market/change-requests",
  "/product/list",
  "/market/registration",
  "/showroom/registration",
  "/market/list",
  "/showroom/list",
  "/member/list",
];

/** 상세 화면(`/market/registration/12`)도 해당 메뉴에 속한 것으로 본다 */
function matches(item: MenuItem, pathname: string) {
  return (
    Boolean(item.path) &&
    (pathname === item.path || pathname.startsWith(`${item.path}/`))
  );
}

/** 현재 경로가 속한 그룹/하위 메뉴를 찾아 브레드크럼을 만든다 */
function resolveBreadcrumb(pathname: string) {
  for (const group of GROUPS) {
    const child = group.children?.find((item) => matches(item, pathname));
    if (child) {
      return { title: group.label, subtitle: child.label };
    }
    if (matches(group, pathname)) {
      return { title: group.label, subtitle: undefined };
    }
  }
  return { title: undefined, subtitle: undefined };
}

/**
 * 어드민 셸 — 사이드바(240px, 전체 높이) + 우측 [탑바 56px + 본문 24px 패딩].
 * 탑바는 브레드크럼만 담당하고, 상세 화면처럼 자체 헤더가 필요한 페이지는
 * 본문에서 직접 타이틀을 렌더링한다.
 */
export default function MainLayout() {
  const location = useLocation();
  const { title, subtitle: menuSubtitle } = resolveBreadcrumb(
    location.pathname
  );
  // 상세 화면이 올린 레코드 이름(usePageSubtitle) — 없으면 메뉴 하위 라벨
  const [pageSubtitle, setPageSubtitle] = useState<string | null>(null);
  const subtitle = pageSubtitle ?? menuSubtitle;
  const outletContext = useMemo<ShellOutletContext>(
    () => ({ setSubtitle: setPageSubtitle }),
    []
  );
  const { pendingCount: brandPending } = useGetSellerPendingCount();
  const { pendingCount: influencerPending } = useGetCreatorPendingCount();
  const { pendingCount: changeRequestPending } =
    useGetChangeRequestPendingCount();
  const { unansweredCount: inquiryUnanswered } = useGetInquiryUnansweredCount();
  const { data: contractSummary } = useGetAdminContractSummary();
  const { data: groupBuySummary } = useGetAdminGroupBuySummary();
  const { data: settlementSummary } = useGetAdminSettlementSummary();
  const { data: claimSummary } = useGetClaimSummary();
  const { data: refundSummary } = useGetRefundSummary();
  const { data: exceptionSummary } = useGetExceptionSummary();
  const { data: threadSummary } = useGetThreadSummary();
  const { data: postSummary } = useGetAdminPostSummary();
  // 탑바 운영자 이름(GET /v1/admin/me · 어-16) — 받기 전 · 실패면 이름 없이 둔다
  const { data: me } = useAdminMe();
  const { data: adminBadges } = useGetAdminBadges();
  // 메뉴 숫자의 빨강 판정용 — 홈 화면과 같은 캐시(5분)를 쓴다
  const { data: home } = useGetAdminHome();

  // 목록 화면은 메뉴에 지정된 제목을 페이지 타이틀로 쓴다.
  // 상세 화면(하위 경로)은 브랜드명 등 자체 타이틀을 렌더링하므로 비워둔다.
  const currentItem = ALL_ITEMS.find((item) => item.path === location.pathname);
  const pageTitle = SELF_TITLED_PATHS.includes(location.pathname)
    ? undefined
    : (currentItem?.pageTitle ?? currentItem?.label);
  const menus = withPostCount(
    withThreadCount(
      withGroupBuyCount(
        withContractCount(
          withCsCounts(
            withOnboardingCounts(
              MENUS,
              brandPending,
              influencerPending,
              changeRequestPending
            ),
            inquiryUnanswered
          ),
          contractActionRequiredCount(contractSummary)
        ),
        groupBuySummary?.actionRequiredCount ?? 0
      ),
      getThreadMenuBadge(threadSummary)
    ),
    postSummary?.actionRequired ?? 0
  );

  return (
    <div className="flex h-screen bg-sz-n-50">
      {/*
        서버 배지(`GET /v1/admin/badges` · 백엔드 58 5-33)가 그룹 배지 · 입점 하위 · CS 하위를 덮는다 — 「홈 할 일 합계 = 배지 합」을 서버가 보장한다. 응답이 없으면 아래 화면별 요약 값이 남고,
        거래 하위(반품·교환 · 환불 · 예외) 숫자는 서버가 나눠 주지 않아 화면별 요약 값을 쓴다.
      */}
      <Sidebar
        menus={withUrgentMenus(
          withAdminBadges(
            withTransactionCounts(
              withSettlementCount(menus, settlementSummary?.gnbBadge ?? 0),
              {
                claim: claimSummary?.disputeCount ?? 0,
                refund: refundSummary?.badge ?? 0,
                exception: exceptionSummary?.badge ?? 0,
              }
            ),
            adminBadges
          ),
          home?.todo.rows
        )}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header title={title} subtitle={subtitle} operatorName={me?.name} />
        <main className="flex min-h-0 flex-1 flex-col overflow-auto p-6">
          {pageTitle && (
            <h1 className="mb-4 shrink-0 text-[20px] font-semibold text-sz-n-900">
              {pageTitle}
            </h1>
          )}
          <Outlet context={outletContext} />
        </main>
      </div>
    </div>
  );
}
