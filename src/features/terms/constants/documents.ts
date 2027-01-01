import type {
  TermsDocumentKey,
  TermsListItem,
  TermsListResponse,
  TermsTarget,
  TermsType,
} from "@/features/terms/types/terms";

export interface TermsSlot {
  /** 주소에 적는 값(`?doc=studio-terms`) */
  id: string;
  /** 서버의 문서 구분값 — 자리가 없는 예전 문서는 null */
  key: TermsDocumentKey | null;
  group: string;
  name: string;
  type: TermsType;
  target: TermsTarget;
}

const MARKETING_NAME = "마케팅 목적의 개인정보 수집 및 이용 동의";

/** 앱과 가입 화면이 읽는 문서 8개 — 서버가 구분값으로 미리 만들어 두고, 버전이 없으면 「등록된 버전 없음」이다 */
export const TERMS_SLOTS: Array<TermsSlot> = [
  {
    id: "consumer-terms",
    key: "CONSUMER_TERMS",
    group: "소비자",
    name: "소비자 이용약관",
    type: "TERMS_OF_SERVICE",
    target: "USER",
  },
  {
    id: "consumer-marketing",
    key: "CONSUMER_MARKETING_CONSENT",
    group: "소비자",
    name: MARKETING_NAME,
    type: "MARKETING_CONSENT",
    target: "USER",
  },
  {
    id: "consumer-ad",
    key: "CONSUMER_ADVERTISING_CONSENT",
    group: "소비자",
    name: "광고성 정보 수신 동의",
    type: "ADVERTISING_CONSENT",
    target: "USER",
  },
  {
    id: "partner-terms",
    key: "PARTNER_TERMS",
    group: "브랜드",
    name: "파트너센터 이용약관",
    type: "TERMS_OF_SERVICE",
    target: "BRAND",
  },
  {
    id: "studio-terms",
    key: "STUDIO_TERMS",
    group: "인플루언서",
    name: "쇼룸 스튜디오 이용약관",
    type: "TERMS_OF_SERVICE",
    target: "INFLUENCER",
  },
  {
    id: "studio-marketing",
    key: "INFLUENCER_MARKETING_CONSENT",
    group: "인플루언서",
    name: MARKETING_NAME,
    type: "MARKETING_CONSENT",
    target: "INFLUENCER",
  },
  {
    id: "privacy",
    key: "PRIVACY_POLICY",
    group: "공통",
    name: "개인정보 처리방침",
    type: "PRIVACY_POLICY",
    target: "ALL",
  },
  {
    id: "operation-policy",
    key: "OPERATION_POLICY",
    group: "공통",
    name: "서비스 운영정책",
    type: "OPERATION_POLICY",
    target: "ALL",
  },
];

/** 화면의 문서 한 줄 */
export interface TermsDocumentRow extends TermsSlot {
  item: TermsListItem | null;
}

/**
 * 서버 문서를 8개 자리에 넣는다. 구분값이 없는 문서(예전 [문서 등록]으로 만든 것)는
 * 맨 아래 「그 밖의 문서」로 보인다 — 숨기면 등록해 둔 본문을 볼 길이 없어진다.
 */
export function toDocumentRows(
  list: TermsListResponse
): Array<TermsDocumentRow> {
  const rows: Array<TermsDocumentRow> = TERMS_SLOTS.map((slot) => ({
    ...slot,
    item: list.content.find((item) => item.documentKey === slot.key) ?? null,
  }));
  const others = list.content
    .filter((item) => !rows.some((row) => row.item === item))
    .map((item) => ({
      id: `document-${item.documentId}`,
      key: item.documentKey,
      group: "그 밖의 문서",
      name: item.name,
      type: item.type,
      target: item.target,
      item,
    }));
  return [...rows, ...others];
}

/** 새 버전을 등록할 때 개정 사유를 적는 문서 — 소비자 이용약관 · 서비스 운영정책(AJ-8) */
export function needsReason(row: TermsSlot) {
  return (
    row.type === "OPERATION_POLICY" ||
    (row.type === "TERMS_OF_SERVICE" && row.target === "USER")
  );
}
