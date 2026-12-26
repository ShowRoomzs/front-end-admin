import type { HistoryItem } from "@/common/components/HistoryList/HistoryList";
import { formatDateTimeShort } from "@/common/utils/formatDate";
import {
  ACTOR_LABEL,
  DOCUMENT_LABEL,
  EVENT_LABEL,
  HISTORY_TONE,
} from "@/features/contract/constants/labels";
import { ESTABLISHED_SUFFIX } from "@/features/contract/constants/provisional";
import type {
  AdminContractCancelRequestInfo,
  AdminContractHistory,
} from "@/features/contract/types";

/** 상세 문자열에 서버 시각(ISO)·null이 섞여 오면 화면 표기로 바꾼다 */
const ISO_IN_TEXT =
  /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?/g;

function humanize(detail: string | null) {
  return detail
    ? detail
        .replace(ISO_IN_TEXT, (match) => formatDateTimeShort(match))
        .replace(/\bnull\b/g, "없음")
    : detail;
}

/**
 * 이력에서 숨기는 이벤트.
 * - 생성본 발급은 시스템 기록이라 시안 이력에 없다(파트너·스튜디오도 숨긴다).
 * - 브랜드/인플루언서 서명은 서명 현황 저장 한 번에 `SIGNATURE_UPDATED`와 함께 **이중으로** 남는다 —
 *   시안은 저장 한 번 = 한 줄(처리자·기준 시각)이라 변경 내역이 담긴 갱신 기록만 남긴다.
 */
const HIDDEN_EVENTS: Array<AdminContractHistory["eventType"]> = [
  "CONTRACT_PDF_GENERATED",
  "BRAND_SIGNED",
  "CREATOR_SIGNED",
  "BOTH_SIGNED_CONFIRMED",
  // 공구 생성 처리와 같은 순간에 남는다 — 시안은 「공구 생성 · GRB-…」 한 줄(CONCLUDED)이다
  "GROUP_BUY_CREATED",
  // rev.8 ② — 재발송 요청은 20a 운영팀 채널에서 끝난다. 계약 관리에는 이력도 두지 않는다
  "RESEND_REQUESTED",
  "RESEND_HANDLED",
  // 성립은 시스템 기록이다 — 시안 B7은 양측 서명 저장 줄에 「(계약 성립)」으로 붙인다
  "ESTABLISHED",
];

/** 모두싸인에서 운영자가 한 일 — 이력 메타에 「· 모두싸인」을 붙인다(시안 B3) */
const VIA_MODUSIGN: Array<AdminContractHistory["eventType"]> = [
  "SIGNATURE_SENT",
];

/**
 * 같은 시각에 찍힌 이벤트의 논리 순서 — 승인 모달 하나가 「검토 통과」와 「서명 요청 발송」을
 * 같은 순간에 남기는데 서버 저장 순서가 거꾸로 올 수 있다. 숫자가 클수록 나중 일이다.
 */
const SAME_TIME_RANK: Partial<
  Record<AdminContractHistory["eventType"], number>
> = {
  CREATED: 0,
  REVIEW_REQUESTED: 1,
  REVIEW_APPROVED: 2,
  REVIEW_REJECTED: 2,
  SIGNATURE_SENT: 3,
  CONCLUDED: 5,
  GROUP_BUY_CREATED: 6,
};

/**
 * 최신순으로 맞춘다 — 같은 분에 찍힌 이벤트는 서버 순서의 역순이 곧 최신순이므로
 * 서버 방향을 먼저 최신순으로 뒤집은 뒤 시각으로 안정 정렬한다.
 */
function newestFirst(history: Array<AdminContractHistory>) {
  const ascending =
    history.length > 1 &&
    history[0].occurredAt <= history[history.length - 1].occurredAt;
  const base = ascending ? [...history].reverse() : [...history];
  return base.sort((a, b) => {
    // 화면은 분 단위로 보이므로 같은 분 안에서는 논리 순서를 먼저 따른다(몇 초 차이로 뒤집히지 않게)
    const byMinute = b.occurredAt
      .slice(0, 16)
      .localeCompare(a.occurredAt.slice(0, 16));
    if (byMinute !== 0) {
      return byMinute;
    }
    const rankA = SAME_TIME_RANK[a.eventType];
    const rankB = SAME_TIME_RANK[b.eventType];
    if (rankA !== undefined && rankB !== undefined && rankA !== rankB) {
      return rankB - rankA;
    }
    return b.occurredAt.localeCompare(a.occurredAt);
  });
}

/**
 * 체결 문서 업로드·삭제 — 서버 상세 문자열에 문서 코드(SIGNED_PDF…)가 그대로 섞여 온다.
 * 시안은 「서명 PDF 업로드」 · 「감사추적인증서 업로드」 한 줄이다.
 */
function documentEventLabel(entry: AdminContractHistory) {
  if (
    entry.eventType !== "DOCUMENT_UPLOADED" &&
    entry.eventType !== "DOCUMENT_DELETED"
  ) {
    return null;
  }
  const action = entry.eventType === "DOCUMENT_UPLOADED" ? "업로드" : "삭제";
  const type = (
    Object.keys(DOCUMENT_LABEL) as Array<keyof typeof DOCUMENT_LABEL>
  ).find((key) => entry.detail?.includes(key));
  return type ? `${DOCUMENT_LABEL[type]} ${action}` : `체결 문서 ${action}`;
}

/** 서버 이력 한 줄만으로는 시안 문구를 못 만드는 값 — 상세 응답의 다른 블록에서 받는다 */
export interface HistoryContext {
  cancelRequest?: AdminContractCancelRequestInfo | null;
  /** 시안 B7 「공구 생성 · GRB-…」 */
  groupBuyNumber?: string | null;
  /** 해지가 생성 공구를 함께 종료했는가 — 공구가 없던 해지면 「생성 공구 함께 종료」를 뺀다 */
  groupBuyClosed?: boolean;
}

/**
 * 서버 이력 → 처리 이력(최신순). 어드민은 모든 수동 처리의 처리자를 **실명**으로 남긴다
 * (파트너·스튜디오 쪽은 「어드민」·「운영자」로 익명).
 */
export function toHistoryItems(
  history: Array<AdminContractHistory>,
  context: HistoryContext = {}
): Array<HistoryItem> {
  const items = toServerHistoryItems(history, context);
  const requestItem = cancelRequestItem(context.cancelRequest);
  if (!requestItem) {
    return items;
  }
  // 최신순 목록에 요청 시각 자리로 끼워 넣는다
  const index = items.findIndex(
    (item) => (item.processedAt ?? "") < (requestItem.processedAt ?? "")
  );
  return index < 0
    ? [...items, requestItem]
    : [...items.slice(0, index), requestItem, ...items.slice(index)];
}

/**
 * 시안 B6 이력의 「취소 요청 · 소통 스레드 / 08.14 10:05 · 무드코스메틱」 — 요청은 서버 이력 이벤트가 아니라
 * 운영자가 취소할 때 기록한 값(`cancelRequest`)이라 여기서 한 줄로 만든다. 직권·기록 이전 건은 없다.
 */
function cancelRequestItem(
  cancelRequest?: AdminContractCancelRequestInfo | null
): HistoryItem | null {
  if (!cancelRequest?.requestedAt || !cancelRequest.requesterName) {
    return null;
  }
  return {
    label: cancelRequest.requestChannelLabel
      ? `취소 요청 · ${cancelRequest.requestChannelLabel}`
      : "취소 요청",
    processedAt: cancelRequest.requestedAt,
    tone: "accent",
    processorName: cancelRequest.requesterName,
  };
}

/** 서버 변경 문자열의 한 조각 — 「브랜드 서명: null → 2026-09-27T05:05」 */
const SIGNATURE_CHANGE = /^(브랜드|인플루언서) 서명: (\S+) → (\S+)$/;

/**
 * 서명 현황 저장 한 번의 요약 — 서버는 변경 내역을 원문(「브랜드 서명: null → …」)으로 남긴다.
 * 시안 이력은 「서명 현황 갱신 · 브랜드 서명 완료 확인」 / 「… · 양측 서명 완료 확인」처럼 결과만 적는다.
 * 양측 완료는 같은 저장에서 남는 `BOTH_SIGNED_CONFIRMED`(이력에서는 숨김)로 판정한다.
 */
function signatureUpdateSummary(
  entry: AdminContractHistory,
  history: Array<AdminContractHistory>
) {
  const bothConfirmed = history.some(
    (item) =>
      item.eventType === "BOTH_SIGNED_CONFIRMED" &&
      item.occurredAt.slice(0, 16) === entry.occurredAt.slice(0, 16)
  );
  if (bothConfirmed) {
    // 기-05 — 양측 서명이 차는 순간 계약이 성립한다(시안 B7 「양측 서명 완료 확인(계약 성립)」)
    return history.some((item) => item.eventType === "ESTABLISHED")
      ? `양측 서명 완료 확인${ESTABLISHED_SUFFIX}`
      : "양측 서명 완료 확인";
  }
  const parts = (entry.detail ?? "").split(" / ").map((change) => {
    const match = SIGNATURE_CHANGE.exec(change.trim());
    if (!match) {
      return change.includes("기준 시각만") ? "기준 시각만 갱신" : null;
    }
    const [, party, before, after] = match;
    if (before === "null") {
      return `${party} 서명 완료 확인`;
    }
    return after === "null" ? `${party} 서명 해제` : `${party} 서명 일시 정정`;
  });
  return parts.filter(Boolean).join(" · ") || null;
}

function toServerHistoryItems(
  history: Array<AdminContractHistory>,
  context: HistoryContext
): Array<HistoryItem> {
  const terminated = history.some((item) => item.eventType === "TERMINATED");
  return newestFirst(
    history.filter((entry) => !HIDDEN_EVENTS.includes(entry.eventType))
  ).map((entry) => {
    const document = documentEventLabel(entry);
    if (document) {
      return {
        label: document,
        processedAt: entry.occurredAt,
        tone: HISTORY_TONE[entry.eventType] ?? "muted",
        processorName: entry.actorDisplayName ?? ACTOR_LABEL[entry.actorType],
      };
    }
    const label = EVENT_LABEL[entry.eventType] ?? entry.eventType;
    // 검토 요청의 확인 경고 코드(W1…)는 운영자 화면에서도 의미가 없어 붙이지 않는다
    const detail =
      entry.eventType === "REVIEW_REQUESTED" ||
      // 반려 사유는 코드(AGREEMENT_MISMATCH…)로 오고 본문 카드에 이미 풀어 적혀 있다
      entry.eventType === "REVIEW_REJECTED"
        ? null
        : entry.eventType === "SIGNATURE_UPDATED"
          ? signatureUpdateSummary(entry, history)
          : humanize(entry.detail);
    const actor = entry.actorDisplayName ?? ACTOR_LABEL[entry.actorType];
    // 시안: 모두싸인에서 한 일은 「김운영 · 모두싸인」, 취소 사유는 「김운영 · 사유: …」로 메타 줄에 붙는다
    if (VIA_MODUSIGN.includes(entry.eventType)) {
      return {
        label: detail ? `${label} · ${detail}` : label,
        processedAt: entry.occurredAt,
        tone: HISTORY_TONE[entry.eventType] ?? "muted",
        processorName: `${actor} · 모두싸인`,
      };
    }
    if (entry.eventType === "CANCELED" && detail) {
      return {
        label,
        processedAt: entry.occurredAt,
        tone: HISTORY_TONE[entry.eventType] ?? "muted",
        processorName: `${actor} · 사유: ${detail}`,
      };
    }
    // 시안 B7 「계약 해지 · 생성 공구 함께 종료 · 양측 운영팀 채널 카드 / 김운영 · 사유: …」
    if (entry.eventType === "TERMINATED") {
      return {
        label:
          context.groupBuyClosed === false
            ? "계약 해지 · 양측 운영팀 채널 카드"
            : label,
        processedAt: entry.occurredAt,
        tone: HISTORY_TONE[entry.eventType] ?? "muted",
        processorName: detail ? `${actor} · 사유: ${detail}` : actor,
      };
    }
    // 해지 요청 반려 — 반려 사유(note)를 해지 · 취소와 같은 자리(메타 줄)에 붙인다
    if (entry.eventType === "TERMINATION_REQUEST_REJECTED") {
      return {
        label,
        processedAt: entry.occurredAt,
        tone: HISTORY_TONE[entry.eventType] ?? "muted",
        processorName: detail ? `${actor} · 사유: ${detail}` : actor,
      };
    }
    // 시안 B7 「해지 요청 · 운영팀 채널 / 무드코스메틱 · 상대방 동의 확인」 — 사유는 레일에 있다.
    // 동의 확인은 해지 처리 때 운영자가 체크한 사실이라 해지된 계약에서만 붙인다
    if (entry.eventType === "TERMINATION_REQUESTED") {
      return {
        label,
        processedAt: entry.occurredAt,
        tone: HISTORY_TONE[entry.eventType] ?? "muted",
        processorName: terminated ? `${actor} · 상대방 동의 확인` : actor,
      };
    }
    // 시안 B7 「공구 생성 · GRB-20260814-021」
    if (entry.eventType === "CONCLUDED") {
      return {
        label: context.groupBuyNumber
          ? `${label} · ${context.groupBuyNumber}`
          : label,
        processedAt: entry.occurredAt,
        tone: HISTORY_TONE[entry.eventType] ?? "muted",
        processorName: actor,
      };
    }
    return {
      label: detail ? `${label} · ${detail}` : label,
      processedAt: entry.occurredAt,
      tone: HISTORY_TONE[entry.eventType] ?? "muted",
      processorName: actor,
    };
  });
}
