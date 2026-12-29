import type { HistoryEntry } from "@/common/components/Panel/HistorySection";
import {
  ACTOR_LABEL,
  DOCUMENT_LABEL,
  EVENT_LABEL,
} from "@/features/contract/constants/labels";
import type {
  AdminContractDetail,
  AdminContractHistory,
  ContractEventType,
} from "@/features/contract/types";
import { joinDot } from "@/features/contract/utils/view";

/** 같은 분에 찍힌 일의 앞뒤 — 숫자가 클수록 나중 일이다 */
const SAME_MINUTE_RANK: Partial<Record<ContractEventType, number>> = {
  CREATED: 0,
  REVIEW_REQUESTED: 1,
  REVIEW_APPROVED: 2,
  REVIEW_REJECTED: 2,
  SIGNATURE_UPDATED: 3,
  CONCLUDED: 5,
};

function newestFirst(a: AdminContractHistory, b: AdminContractHistory) {
  const byMinute = b.occurredAt
    .slice(0, 16)
    .localeCompare(a.occurredAt.slice(0, 16));
  if (byMinute !== 0) return byMinute;
  const rank =
    (SAME_MINUTE_RANK[b.eventType] ?? 4) - (SAME_MINUTE_RANK[a.eventType] ?? 4);
  return rank || b.occurredAt.localeCompare(a.occurredAt);
}

/** 서버가 남기는 변경 글 한 조각 — 「브랜드 서명: null → 2026-09-27T05:05」 */
const SIGNATURE_CHANGE = /^(브랜드|인플루언서) 서명: (\S+) → (\S+)$/;

function signatureLabel(
  detail: string | null,
  names: { brand: string; creator: string }
) {
  const parts = (detail ?? "").split(" / ").flatMap((change) => {
    const match = SIGNATURE_CHANGE.exec(change.trim());
    if (!match) return [];
    const [, party, before, after] = match;
    const name = party === "브랜드" ? names.brand : names.creator;
    if (after === "null") return [`${name} 서명 지움`];
    return [before === "null" ? name : `${name} 시각 수정`];
  });
  return joinDot("서명 저장", ...parts);
}

function entryLabel(
  entry: AdminContractHistory,
  names: { brand: string; creator: string }
): string {
  const label = EVENT_LABEL[entry.eventType] ?? "";
  if (entry.eventType === "SIGNATURE_UPDATED") {
    return signatureLabel(entry.detail, names);
  }
  if (
    entry.eventType === "DOCUMENT_UPLOADED" ||
    entry.eventType === "DOCUMENT_DELETED"
  ) {
    const type = (["SIGNED_PDF", "AUDIT_TRAIL"] as const).find((key) =>
      entry.detail?.includes(key)
    );
    if (!type) return label;
    return `${DOCUMENT_LABEL[type]} ${entry.eventType === "DOCUMENT_UPLOADED" ? "올림" : "삭제"}`;
  }
  if (entry.eventType === "TERMINATION_REQUESTED") {
    return `${ACTOR_LABEL[entry.actorType]}가 해지 요청`;
  }
  return label;
}

/** 서버 이력 → 처리 이력(최신순) */
export function toHistoryEntries(
  detail: AdminContractDetail
): Array<HistoryEntry> {
  const names = {
    brand: detail.contract.brand.name,
    creator: detail.contract.creator?.name ?? "인플루언서",
  };
  return detail.history
    .filter((entry) => entry.eventType in EVENT_LABEL)
    .sort(newestFirst)
    .map((entry, index) => ({
      key: `${entry.eventType}-${entry.occurredAt}-${index}`,
      label: entryLabel(entry, names),
      at: entry.occurredAt,
      actor: entry.actorDisplayName ?? ACTOR_LABEL[entry.actorType],
    }));
}
