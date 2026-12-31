import type {
  TermsListItem,
  TermsListResponse,
  TermsTarget,
  TermsType,
} from "@/features/terms/types/terms";

export interface TermsSlot {
  /** 주소에 적는 값(`?doc=studio-terms`) */
  id: string;
  group: string;
  name: string;
  type: TermsType;
  target: TermsTarget;
  /** 같은 유형 · 대상이 둘인 문서(소비자 마케팅)를 이름으로 가른다 */
  matches?: (name: string) => boolean;
  /** 지금 서버에 등록하면 다른 문서와 섞이는 문서 — 서버가 문서 구분값을 줄 때까지 막는다(AJ-41) */
  isRegisterBlocked?: boolean;
}

const isAdNotice = (name: string) => name.includes("광고성");
const MARKETING_NAME = "마케팅 목적의 개인정보 수집 및 이용 동의";

/**
 * 앱과 가입 화면이 읽는 문서 8개(AJ-41). 서버에 없는 문서는 「등록된 버전 없음」으로 보인다.
 * 지금 서버는 문서 구분값이 없어 유형 · 대상(소비자 마케팅은 이름까지)으로 찾는다.
 */
export const TERMS_SLOTS: Array<TermsSlot> = [
  {
    id: "consumer-terms",
    group: "소비자",
    name: "소비자 이용약관",
    type: "TERMS_OF_SERVICE",
    target: "USER",
  },
  {
    id: "consumer-marketing",
    group: "소비자",
    name: MARKETING_NAME,
    type: "MARKETING_CONSENT",
    target: "USER",
    matches: (name) => !isAdNotice(name),
  },
  {
    id: "consumer-ad",
    group: "소비자",
    name: "광고성 정보 수신 동의",
    type: "MARKETING_CONSENT",
    target: "USER",
    matches: isAdNotice,
    isRegisterBlocked: true,
  },
  {
    id: "partner-terms",
    group: "브랜드",
    name: "파트너센터 이용약관",
    type: "TERMS_OF_SERVICE",
    target: "BRAND",
  },
  {
    id: "studio-terms",
    group: "인플루언서",
    name: "쇼룸 스튜디오 이용약관",
    type: "TERMS_OF_SERVICE",
    target: "INFLUENCER",
  },
  {
    id: "studio-marketing",
    group: "인플루언서",
    name: MARKETING_NAME,
    type: "MARKETING_CONSENT",
    target: "INFLUENCER",
  },
  {
    id: "privacy",
    group: "공통",
    name: "개인정보 처리방침",
    type: "PRIVACY_POLICY",
    target: "ALL",
  },
  {
    id: "operation-policy",
    group: "공통",
    name: "서비스 운영정책",
    type: "OPERATION_POLICY",
    target: "ALL",
  },
];

/** 화면의 문서 한 줄 — `item`이 없으면 아직 서버에 없는 문서 */
export interface TermsDocumentRow extends TermsSlot {
  item: TermsListItem | null;
}

/**
 * 광고성 정보 수신 동의와 개정 사유를 따로 받는 서버인가(AF-53 · AJ-8 — 같은 배포에 함께 들어 있다).
 * 문서가 하나도 없어도 서버가 아는 유형은 건수에 모두 온다.
 */
export const isSplitConsentServer = (list: TermsListResponse) =>
  list.typeCounts.some(({ type }) => type === "ADVERTISING_CONSENT");

/**
 * 다음 서버의 소비자 동의 두 자리 — 유형이 갈렸다. 서버가 배포하며 소비자 마케팅 문서를 모두 광고성으로 옮기는데(V261)
 * 이름이 광고성이 아닌 것은 다른 동의라 그 자리에 넣지 않는다.
 */
const toSplitSlot = (slot: TermsSlot): TermsSlot =>
  slot.id === "consumer-ad"
    ? { ...slot, type: "ADVERTISING_CONSENT", isRegisterBlocked: false }
    : slot;

/**
 * 서버 문서를 8개 자리에 넣는다. 자리가 없는 문서(예전 [문서 등록]으로 만든 것)는
 * 맨 아래 「그 밖의 문서」로 보인다 — 숨기면 등록해 둔 본문을 볼 길이 없어진다.
 */
export function toDocumentRows(
  list: TermsListResponse
): Array<TermsDocumentRow> {
  const rest = [...list.content];
  const slots = isSplitConsentServer(list)
    ? TERMS_SLOTS.map(toSplitSlot)
    : TERMS_SLOTS;
  const rows: Array<TermsDocumentRow> = slots.map((slot) => {
    const index = rest.findIndex(
      (item) =>
        item.type === slot.type &&
        item.target === slot.target &&
        (slot.matches?.(item.name) ?? true)
    );
    return { ...slot, item: index < 0 ? null : rest.splice(index, 1)[0] };
  });
  const others = rest.map((item) => ({
    id: `document-${item.documentId}`,
    group: "그 밖의 문서",
    name: item.name,
    type: item.type,
    target: item.target,
    item,
  }));
  // 같은 유형 · 대상이 둘이면 앱이 어느 것을 보일지 알 수 없다 — 남은 문서를 정리할 때까지 새로 만들지 못하게 막는다
  const ad = rows.find((row) => row.id === "consumer-ad");
  if (
    ad?.item === null &&
    rest.some((item) => item.type === ad.type && item.target === ad.target)
  ) {
    ad.isRegisterBlocked = true;
  }
  return [...rows, ...others];
}

/** 새 버전을 등록할 때 개정 사유를 적는 문서 — 소비자 이용약관 · 서비스 운영정책(AJ-8) */
export function needsReason(row: TermsSlot) {
  return (
    row.type === "OPERATION_POLICY" ||
    (row.type === "TERMS_OF_SERVICE" && row.target === "USER")
  );
}
