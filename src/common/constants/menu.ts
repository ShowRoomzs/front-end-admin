import type { MenuGroup } from "@/common/types/menu";

/**
 * 어드민 왼쪽 메뉴 23줄(AJ-59 · 시안 22 M1). 접지 않고 모두 보인다.
 * 숫자는 `useMenuCounts`가 `id`로 채운다. 주소는 예전 그대로라 메뉴 이름과 다를 수 있다.
 */
export const ADMIN_MENU: Array<MenuGroup> = [
  {
    id: "home",
    items: [{ id: "home", label: "홈", path: "/" }],
  },
  {
    id: "member",
    label: "회원",
    items: [
      {
        id: "brand-application",
        label: "브랜드 입점 신청",
        path: "/market/registration",
      },
      {
        id: "influencer-application",
        label: "인플루언서 입점 신청",
        path: "/showroom/registration",
      },
      {
        id: "change-request",
        label: "정보 변경 요청",
        path: "/market/change-requests",
      },
      { id: "brand", label: "브랜드", path: "/market/list" },
      { id: "influencer", label: "인플루언서", path: "/showroom/list" },
      { id: "consumer", label: "소비자", path: "/member/list" },
    ],
  },
  {
    id: "group-buy",
    label: "공구",
    items: [
      { id: "product", label: "상품 관리", path: "/product/list" },
      { id: "contract", label: "계약 관리", path: "/contract" },
      {
        id: "group-buy",
        label: "공구 관리",
        path: "/group-buy",
        isTitleInShell: true,
      },
    ],
  },
  {
    id: "trade",
    label: "거래",
    items: [
      {
        id: "order",
        label: "주문 관리",
        path: "/order/list",
        isTitleInShell: true,
      },
      {
        id: "claim",
        label: "반품·교환",
        path: "/order/claim",
        isTitleInShell: true,
      },
      {
        id: "refund",
        label: "환불 관리",
        path: "/order/refund",
        isTitleInShell: true,
      },
      {
        id: "settlement",
        label: "정산 관리",
        path: "/settlement/group-buy",
        isTitleInShell: true,
      },
    ],
  },
  {
    id: "support",
    label: "문의·소통",
    items: [
      {
        id: "inquiry",
        label: "1:1 문의",
        path: "/support/inquiry",
        isTitleInShell: true,
      },
      {
        id: "product-inquiry",
        label: "상품 문의",
        path: "/support/product-inquiry",
        isTitleInShell: true,
      },
      {
        id: "channel",
        label: "운영팀 채널",
        path: "/monitoring/threads",
        isTitleInShell: true,
      },
      {
        id: "issue",
        label: "이슈·스레드",
        path: "/monitoring/issues",
        isTitleInShell: true,
      },
    ],
  },
  {
    id: "content",
    label: "콘텐츠",
    items: [
      { id: "post", label: "게시물", path: "/monitoring/posts" },
      {
        id: "notice",
        label: "공지 관리",
        path: "/support/notice",
        isTitleInShell: true,
      },
      {
        id: "faq",
        label: "FAQ 관리",
        path: "/support/faq",
        isTitleInShell: true,
      },
    ],
  },
  {
    id: "operation",
    label: "운영",
    items: [
      { id: "metrics", label: "운영 지표", path: "/metrics" },
      {
        id: "terms",
        label: "약관·정책 관리",
        path: "/settings/terms",
        isTitleInShell: true,
      },
    ],
  },
];
