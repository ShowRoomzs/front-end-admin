import type {
  ChangeDiffRow,
  ChangeRequestDetailInfo,
} from "@/features/changeRequest/services/changeRequestService";
import { withSubjectParticle } from "@/features/thread/utils/format";

/** 서버 이름 → 화면 이름(시안 05). 없으면 서버 이름 그대로 */
const FIELD_LABELS: Record<string, string> = {
  "사업자 유형": "사업자 구분",
  "사업자등록증 상호": "상호",
  "정산 계좌 예금주": "예금주",
  "본인 인증 실명": "본인인증 이름",
};
/** 인플루언서는 「사업자 구분」이 아니라 「사업자 여부」로 부른다 */
const FIELD_KEY_LABELS: Record<string, string> = {
  CREATOR_BUSINESS_TYPE: "사업자 여부",
};

export interface ChangedValue {
  key: string;
  label: string;
  /** undefined면 이전 값을 그리지 않는다 */
  before: string | null | undefined;
  after: string;
  /** 값 아래 노란 글씨 — 승인을 막지는 않는다 */
  warning?: string;
}

export interface KeptValue {
  label: string;
  value: string | null;
  note?: string;
}

/** 생년월일(19950812 · 1995-08-12)을 1995.08.12로. 가려진 값(1995-**-**)은 그대로 */
export function formatBirthday(value: string | null | undefined) {
  const digits = value?.replace(/[^0-9]/g, "");
  return digits?.length === 8
    ? `${digits.slice(0, 4)}.${digits.slice(4, 6)}.${digits.slice(6)}`
    : (value ?? null);
}

/** 「간이과세자(세금계산서 발급 불가)」 → 이름과 괄호 안 */
export function splitTaxType(label: string | null | undefined) {
  const match = label?.match(/^(.+?)\((.+)\)$/);
  return { name: match?.[1] ?? label ?? null, note: match?.[2] ?? null };
}

/**
 * 주민등록번호는 앞자리도 보이지 않는다(결정 7-41). 서버가 아직 앞 6자리를 내려주어(백엔드 요청 AF-60)
 * 받은 값이 무엇이든 「등록됨」으로만 적는다.
 */
function hideResidentNumber(value: string | null) {
  return value && "등록됨";
}

function formatValue(fieldKey: string, value: string | null) {
  if (fieldKey === "CREATOR_RESIDENT_NUMBER") {
    return hideResidentNumber(value);
  }
  if (fieldKey === "REPRESENTATIVE_BIRTHDATE") {
    return formatBirthday(value);
  }
  if (fieldKey === "CREATOR_TAX_TYPE") {
    const { name, note } = splitTaxType(value);
    return note ? `${name} · ${note}` : name;
  }
  return value;
}

export function findRow(detail: ChangeRequestDetailInfo, fieldKey: string) {
  return detail.diff.find((row) => row.fieldKey === fieldKey);
}

/** 예금주 대조 결과. 브랜드는 등록된 상호, 인플루언서는 본인인증 이름과 비교한다 */
function holderWarning(detail: ChangeRequestDetailInfo) {
  const check = detail.holderCheck;
  if (!check?.mismatch || detail.status !== "PENDING") {
    return undefined;
  }
  return detail.type === "CREATOR_ACCOUNT"
    ? `본인인증 이름 「${check.currentHolder ?? "—"}」${withParticle(check.currentHolder)} 다릅니다`
    : `등록된 상호 「${check.companyName ?? "—"}」${withParticle(check.companyName)} 다릅니다`;
}

/** 「과/와」 — 이름의 받침에 맞춘다 */
function withParticle(name: string | null | undefined) {
  return withSubjectParticle(name ?? "").endsWith("가") ? "와" : "과";
}

function getWarning(detail: ChangeRequestDetailInfo, row: ChangeDiffRow) {
  if (row.fieldKey === "ACCOUNT_HOLDER" || row.fieldKey === "HOLDER") {
    return holderWarning(detail);
  }
  if (row.fieldKey === "CREATOR_RESIDENT_NUMBER") {
    const birthday = detail.compareItems?.find(
      (item) => item.key === "BIRTHDAY"
    );
    return birthday?.serverCheck === "MISMATCH"
      ? "본인인증 생년월일과 다릅니다"
      : undefined;
  }
  return undefined;
}

/**
 * 요청자가 새로 낸 값. 요청에 따라 저절로 바뀌는 값(지급 방식 · 정산 증빙 · 폐업)은 「승인하면」이 문장으로 알리므로 뺀다.
 * 인플루언서 계좌의 예금주는 서버가 비교용(CHECK)으로 주지만 새로 낸 값이라 넣는다.
 */
function isRequested(row: ChangeDiffRow) {
  return row.requestedValue !== null && row.source !== "DERIVED";
}

export function getChangedValues(
  detail: ChangeRequestDetailInfo
): Array<ChangedValue> {
  // 처리한 인플루언서 계좌는 서버가 「현재 값」으로 이미 바뀐 계좌를 준다 — 이전 값이라고 보이면 틀린다
  const isBeforeUnknown = (row: ChangeDiffRow) =>
    detail.type === "CREATOR_ACCOUNT" &&
    detail.status === "APPROVED" &&
    row.fieldKey === "ACCOUNT_NUMBER";

  return detail.diff.filter(isRequested).map((row) => ({
    key: row.fieldKey,
    label: toLabel(row.label, row.fieldKey),
    before: isBeforeUnknown(row)
      ? undefined
      : formatValue(row.fieldKey, row.currentValue),
    after: formatValue(row.fieldKey, row.requestedValue) ?? "—",
    warning: getWarning(detail, row),
  }));
}

/** 시안 05의 「안 바뀌는 정보」 순서 — 없는 이름은 뒤로 */
const KEPT_ORDER = [
  "이름",
  "사업자 구분",
  "사업자 여부",
  "상호",
  "대표자명",
  "사업자등록번호",
  "정산 계좌",
  "예금주",
  "본인인증 이름",
];

/** 이 요청으로 바뀌지 않는 값 — 접어 둔다. `member`는 회원 상세에서 읽은 지금 값 */
export function getKeptValues(
  detail: ChangeRequestDetailInfo,
  member: Array<KeptValue> = []
): Array<KeptValue> {
  const kept = detail.diff
    .filter(
      (row) =>
        !isRequested(row) &&
        // 등록증에서 읽을 값은 서버에 없고, 브랜드명은 변경 요청으로 받지 않는다(백엔드 요청 AF-7)
        row.source !== "DOCUMENT" &&
        row.fieldKey !== "MARKET_NAME"
    )
    // 폐업 번호처럼 요청의 결과로 적힌 줄은 지금 값만 쓴다. 지급 방식 · 증빙은 「승인하면」에 있다
    .filter(
      (row) =>
        row.source !== "DERIVED" ||
        row.fieldKey === "CREATOR_BUSINESS_REG_NUMBER"
    )
    .map(
      (row): KeptValue => ({
        label: toLabel(row.label, row.fieldKey),
        value: formatValue(row.fieldKey, row.currentValue),
        note:
          row.fieldKey === "ACCOUNT_HOLDER" ? getHolderNote(detail) : undefined,
      })
    );

  const known = new Set(detail.diff.map((row) => row.label));
  const references = detail.referenceItems
    .filter((item) => !known.has(item.label))
    .map((item) => ({
      label: toLabel(item.label),
      value: item.label.includes("주민등록번호")
        ? hideResidentNumber(item.value)
        : item.value,
    }));
  const shown = new Set(
    [...kept, ...references, ...getChangedValues(detail)].map(
      (item) => item.label
    )
  );
  const order = (item: KeptValue) => {
    const index = KEPT_ORDER.indexOf(item.label);
    return index < 0 ? KEPT_ORDER.length : index;
  };
  return [
    ...kept,
    ...references,
    ...member.filter((item) => !shown.has(item.label)),
  ].sort((a, b) => order(a) - order(b));
}

function getHolderNote(detail: ChangeRequestDetailInfo) {
  if (detail.status !== "PENDING") {
    return undefined;
  }
  if (detail.approvalImpact?.accountChangeRequired) {
    return "상호 명의";
  }
  return detail.type === "TO_BUSINESS" && !detail.holderCheck?.mismatch
    ? "그대로 사용 가능"
    : undefined;
}

function toLabel(label: string, fieldKey?: string) {
  return (
    (fieldKey && FIELD_KEY_LABELS[fieldKey]) || FIELD_LABELS[label] || label
  );
}

/** 홈택스에서 찾아볼 번호 — 개인사업자로 바꾸는 요청은 새로 낸 번호다 */
export function getBusinessNumber(detail: ChangeRequestDetailInfo) {
  const row =
    findRow(detail, "CREATOR_BUSINESS_REG_NUMBER") ??
    findRow(detail, "BUSINESS_REG_NUMBER");
  return row && isRequested(row)
    ? row.requestedValue
    : (row?.currentValue ?? null);
}
