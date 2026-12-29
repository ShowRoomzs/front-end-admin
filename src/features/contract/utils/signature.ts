import type { AdminContractDetail } from "@/features/contract/types";
import {
  EMPTY_DATE_TIME,
  nowForServer,
  sameMinute,
  toDateTimeText,
  toServerComparable,
  toServerDateTime,
  type DateTimeText,
} from "@/features/contract/utils/datetime";

export interface SignDraft {
  isSigned: boolean;
  text: DateTimeText;
}

export interface SignDrafts {
  brand: SignDraft;
  creator: SignDraft;
}

const toDraft = (signedAt: string | null): SignDraft => ({
  isSigned: !!signedAt,
  text: signedAt ? toDateTimeText(signedAt) : EMPTY_DATE_TIME,
});

export const initialDrafts = (detail: AdminContractDetail): SignDrafts => ({
  brand: toDraft(detail.signature.brandSignedAt),
  creator: toDraft(detail.signature.creatorSignedAt),
});

/** 서명 안 함은 null, 날짜나 시각이 틀리면 undefined */
const valueOf = (draft: SignDraft) =>
  draft.isSigned ? (toServerDateTime(draft.text) ?? undefined) : null;

export function isDraftDirty(detail: AdminContractDetail, drafts: SignDrafts) {
  const isSame = (draft: SignDraft, saved: string | null) => {
    const value = valueOf(draft);
    return value !== undefined && sameMinute(value, saved);
  };
  return (
    !isSame(drafts.brand, detail.signature.brandSignedAt) ||
    !isSame(drafts.creator, detail.signature.creatorSignedAt)
  );
}

/** 저장할 값 또는 고쳐야 할 이유 — 순서 규칙은 서버와 같다 */
export function readDrafts(
  detail: AdminContractDetail,
  drafts: SignDrafts
):
  | { error: string }
  | { brandSignedAt: string | null; creatorSignedAt: string | null } {
  const brandSignedAt = valueOf(drafts.brand);
  const creatorSignedAt = valueOf(drafts.creator);
  if (brandSignedAt === undefined || creatorSignedAt === undefined) {
    return { error: "서명한 날짜와 시각을 적어 주세요" };
  }
  const sentAt = toServerComparable(detail.signature.requestedAt) ?? "";
  const now = nowForServer();
  // 칸은 분까지만 적으므로 보낸 시각도 분에서 자른다
  const isInRange = (value: string | null) =>
    !value || (value.slice(0, 16) >= sentAt.slice(0, 16) && value <= now);
  if (!isInRange(brandSignedAt) || !isInRange(creatorSignedAt)) {
    return {
      error: "서명 시각은 서명 요청을 보낸 뒤부터 지금 사이여야 합니다",
    };
  }
  // 보낸 때와 같은 분이면 서버가 「보내기 전」으로 보지 않게 보낸 시각으로 맞춘다
  const clamp = (value: string | null) =>
    value && value < sentAt ? sentAt : value;
  return {
    brandSignedAt: clamp(brandSignedAt),
    creatorSignedAt: clamp(creatorSignedAt),
  };
}
