import type { HistoryDotTone } from "@/common/components/HistoryList/HistoryList";
import type { StatusBadgeVariant } from "@/common/components/StatusBadge/StatusBadge";
import { parseServerDateTime } from "@/common/utils/formatDate";
import {
  CONSUMER_APPEAL_DAYS,
  MEMO_EDIT_WINDOW_HOURS,
  PENDING_TARGET_PATHS,
} from "@/features/consumer/constants/detail";
import type {
  ConsumerElapsed,
  ConsumerMemo,
  ConsumerPendingChipLink,
  ConsumerRecentOrder,
  ServerTone,
} from "@/features/consumer/types/consumerDetail";

/**
 * 정지 종료일(LocalDate · KST 날짜) · 기한(UTC 순간 `…Z`)을 KST 달력 날짜로.
 * 이의 신청 기한 10.22 23:59 KST는 `2026-10-22T14:59:59Z`로 온다 — KST로 바꿔 읽는다.
 */
export function formatKstDate(value: string | null): string {
  return value
    ? parseServerDateTime(value).utcOffset(9).format("YYYY.MM.DD")
    : "—";
}

/**
 * 소비자 이의 신청 기한(KST `YYYY.MM.DD`) — 통지일 + 7일(`CONSUMER_APPEAL_DAYS` · 약관 제32조①).
 * `noticedAt`은 서버 UTC 순간(정지 시각 `suspendedAt`) 또는 KST 날짜(`YYYY-MM-DD` · 정지 전 미리보기의 오늘).
 */
export function consumerAppealDeadline(noticedAt: string | null): string {
  if (!noticedAt) {
    return "—";
  }
  const noticeDate = /^\d{4}-\d{2}-\d{2}$/.test(noticedAt)
    ? parseServerDateTime(`${noticedAt}T00:00:00+09:00`).utcOffset(9)
    : parseServerDateTime(noticedAt).utcOffset(9);
  return noticeDate.add(CONSUMER_APPEAL_DAYS, "day").format("YYYY.MM.DD");
}

/** UTC 이벤트 시각의 시:분만(해제 칩 「해제됨 · 김운영 · 14:22」) */
export function formatServerTime(value: string | null): string {
  return value ? parseServerDateTime(value).format("HH:mm") : "—";
}

export function formatWon(value: number | null): string {
  return value === null ? "—" : `${value.toLocaleString()}원`;
}

/** mm:ss — 자동 잠금 카운트다운 */
export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mm = String(Math.floor(safe / 60)).padStart(2, "0");
  const ss = String(safe % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

/** 가입 후 경과 「6개월 13일」 · 「8개월」 · 「13일」 */
export function formatElapsed(elapsed: ConsumerElapsed | null): string {
  if (!elapsed) return "—";
  const parts: Array<string> = [];
  if (elapsed.months > 0) parts.push(`${elapsed.months}개월`);
  if (elapsed.days > 0 || parts.length === 0) parts.push(`${elapsed.days}일`);
  return parts.join(" ");
}

/** 서버 톤(대문자) → 처리 이력 점 색. 시안 `.h-info`는 액센트 계열이다 */
export function historyTone(tone: ServerTone): HistoryDotTone {
  switch (tone) {
    case "DANGER":
      return "danger";
    case "WARNING":
      return "warn";
    case "SUCCESS":
      return "success";
    case "INFO":
      return "accent";
    default:
      return "muted";
  }
}

/**
 * 최근 주문 상태 칸 — 반품 · 교환 요약이 있으면 그 문구(「반품완료」 · 「교환완료」 · 56 C2),
 * 없으면 배송 이행 상태. 종결된 반품 · 교환은 중립(원칙 ② 종결), 진행 중은 정보색이다.
 */
export function orderStatusBadge(order: ConsumerRecentOrder): {
  variant: StatusBadgeVariant;
  label: string;
} {
  const group = order.groups[0];
  if (!group) return { variant: "neutral", label: "—" };
  if (group.claim) {
    return {
      variant: group.claim.result === null ? "info" : "neutral",
      label: group.claim.label,
    };
  }
  const toneMap: Record<ServerTone, StatusBadgeVariant> = {
    NEUTRAL: "neutral",
    INFO: "info",
    WARNING: "warning",
    SUCCESS: "success",
    DANGER: "danger",
  };
  return {
    variant: toneMap[group.statusTone] ?? "neutral",
    label: group.statusLabel,
  };
}

/** 한 주문에 하위주문(브랜드)이 여럿이면 첫 하위주문 기준 + 「외 N」 */
export function orderBrandLabel(order: ConsumerRecentOrder): string {
  const [first, ...rest] = order.groups;
  if (!first) return "—";
  return rest.length > 0
    ? `${first.brandName} 외 ${rest.length}`
    : first.brandName;
}

export function orderProductLabel(order: ConsumerRecentOrder): string {
  return order.groups[0]?.itemSummary ?? "—";
}

/** 칩 · 링크가 가리키는 어드민 목록 주소 — 쿼리는 서버가 준 그대로(userId 포함) */
export function pendingLinkHref(link: ConsumerPendingChipLink): string {
  const search = new URLSearchParams(link.query).toString();
  return `${PENDING_TARGET_PATHS[link.target]}${search ? `?${search}` : ""}`;
}

/**
 * 수정 · 삭제할 수 없는 메모의 이유 문구(시안 A1 · B1 · C1).
 * 서버 `editable`이 판정이고, 여기서는 어느 문구를 보일지만 고른다.
 * 「24시간 경과」는 **내가 쓴** 메모(서버 `mine` · 58 5-27)에만 맞는 말이다 — 아니면 언제나 참인 「작성자 본인만 …」.
 */
export function memoLockText(
  memo: ConsumerMemo,
  withdrawn: boolean,
  now: number
): string {
  if (withdrawn) return "탈퇴 계정 · 조회 전용";
  const created = parseServerDateTime(memo.createdAt).valueOf();
  const expired = now - created > MEMO_EDIT_WINDOW_HOURS * 60 * 60 * 1000;
  if (memo.mine && expired) {
    return "작성 후 24시간 경과 · 수정·삭제 불가";
  }
  return "작성자 본인만 24시간 내 수정·삭제";
}
