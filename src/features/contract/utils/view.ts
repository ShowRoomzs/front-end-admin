import {
  addBusinessDays,
  describeDueDate,
  toKstDate,
  type DueInfo,
} from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";
import { CLOSED_LABEL } from "@/features/contract/constants/params";
import type {
  AdminContractDetail,
  AdminContractListItem,
  AdminContractQueue,
  ContractFixedFee,
  ContractItem,
  CreatorTaxType,
  SanctionHoldView,
} from "@/features/contract/types";
import { monthDayTime } from "@/features/contract/utils/datetime";
import { formatKRW, formatPercent } from "@/features/contract/utils/format";
import { rewardRangeText } from "@/features/contract/utils/reward";
import dayjs, { type Dayjs } from "dayjs";

/** 검토와 해지 요청은 들어온 날부터 3영업일 내에 답한다 */
const HANDLING_BUSINESS_DAYS = 3;

export type TaskQueue = Exclude<AdminContractQueue, "RESEND" | "EXPIRY">;

/** 처리할 일 — 첫 칸에 적는 이름. 순서는 줄 번호를 만들 때도 쓴다 */
export const TASK_QUEUES: Array<{ queue: TaskQueue; label: string }> = [
  { queue: "REVIEW", label: "검토" },
  { queue: "SIGNATURE", label: "서명 확인" },
  { queue: "CONCLUSION", label: "공구 생성" },
  { queue: "TERMINATION", label: "해지 요청" },
];

type Holidays = ReadonlySet<string> | null;

const NO_HOLIDAYS: ReadonlySet<string> = new Set();

export interface TaskDue {
  date: Dayjs;
  info: DueInfo;
}

const dueOn = (
  date: Dayjs,
  unit: "day" | "business",
  holidays: Holidays
): TaskDue => ({ date, info: describeDueDate(date, unit, holidays) });

/** 들어온 날에서 3영업일 뒤 */
export function handlingDue(
  requestedAt: string | null,
  holidays: Holidays
): TaskDue | null {
  if (!requestedAt) return null;
  const from = toKstDate(parseServerDateTime(requestedAt));
  return dueOn(
    addBusinessDays(from, HANDLING_BUSINESS_DAYS, holidays ?? NO_HOLIDAYS),
    "business",
    holidays
  );
}

const dayDue = (at: string | null, holidays: Holidays): TaskDue | null =>
  at ? dueOn(toKstDate(parseServerDateTime(at)), "day", holidays) : null;

/** 공구가 먼저 시작되면 그때 요청이 닫히므로 둘 가운데 빠른 쪽이 기한이다 */
export function terminationDue(
  detail: AdminContractDetail,
  holidays: Holidays
): { due: TaskDue | null; isStart: boolean } {
  const handling = handlingDue(
    detail.terminationRequest?.requestedAt ?? null,
    holidays
  );
  const start = dayDue(detail.contract.startAt, holidays);
  const isStart = !!start && (!handling || !start.date.isAfter(handling.date));
  return { due: isStart ? start : handling, isStart };
}

/** 목록의 기한. 서명 기한과 해지 요청 시각은 상세에만 있어 `detail`이 오면 채운다 */
export function taskDue(
  queue: TaskQueue,
  item: AdminContractListItem,
  detail: AdminContractDetail | undefined,
  holidays: Holidays
): TaskDue | null {
  switch (queue) {
    case "REVIEW":
      return item.sanctionHold
        ? null
        : handlingDue(item.reviewRequestedAt, holidays);
    case "SIGNATURE":
      return item.sanctionHold
        ? null
        : dayDue(detail?.signature.deadlineAt ?? null, holidays);
    case "CONCLUSION":
      return dayDue(item.startAt, holidays);
    case "TERMINATION":
      return detail ? terminationDue(detail, holidays).due : null;
  }
}

/** 이용 정지된 쪽의 이름 — 「벨라코스」 · 두 쪽이면 「벨라코스 · 예린 뷰티」 */
export function heldName(
  hold: SanctionHoldView | null,
  brandName: string,
  creatorName: string | null
): string {
  const creator = creatorName ?? "인플루언서";
  if (hold?.party === "BRAND") return brandName;
  if (hold?.party === "CREATOR") return creator;
  return `${brandName} · ${creator}`;
}

export function signedCount(detail: AdminContractDetail): number {
  const { brandSignedAt, creatorSignedAt } = detail.signature;
  return (brandSignedAt ? 1 : 0) + (creatorSignedAt ? 1 : 0);
}

export function uploadedCount(detail: AdminContractDetail): number {
  return detail.documents.filter(
    (document) => document.type !== "GENERATED_DRAFT" && document.exists
  ).length;
}

/** 표 마지막 칸 「지금」 */
export function taskNow(
  queue: TaskQueue,
  item: AdminContractListItem,
  detail: AdminContractDetail | undefined
): string {
  if (item.sanctionHold && (queue === "REVIEW" || queue === "SIGNATURE")) {
    return `${heldName(item.sanctionHold, item.brandName, item.creatorName)} 이용 정지`;
  }
  if (queue === "TERMINATION") {
    return item.startAt
      ? `공구 시작 ${parseServerDateTime(item.startAt).format("MM.DD")}`
      : "";
  }
  if (!detail) return "";
  if (queue === "SIGNATURE") return `서명 ${signedCount(detail)} / 2`;
  if (queue === "CONCLUSION") return `문서 ${uploadedCount(detail)} / 2`;
  const checks = reviewChecks(detail).length;
  return checks > 0 ? `확인할 것 ${checks}` : "";
}

/** 검토에서 한 번 더 볼 값 — 기준은 서버 `ContractValidator`의 주의 항목과 같다 */
export interface ReviewCheck {
  key: string;
  label: string;
  name?: string;
  value: string;
  reason: string;
  /** 계약서에서 찾아갈 자리 */
  jump?: string;
  productId?: number;
}

const DISCOUNT_LIMIT = 70;
const REWARD_LIMIT = 40;
const PERIOD_LIMIT = 14;
const START_AHEAD_LIMIT = 60;
const FIXED_FEE_LIMIT = 1_000_000;
const SEE_DETAIL_PAGE = /상세\s*(페이지|설명|정보)?\s*(에|를|을)?\s*참[조고]/;

const discountRate = (item: ContractItem) =>
  item.regularPrice && item.groupBuyPrice !== null
    ? Math.floor(
        ((item.regularPrice - item.groupBuyPrice) * 100) / item.regularPrice
      )
    : 0;

export const isDiscountOver = (item: ContractItem) =>
  discountRate(item) > DISCOUNT_LIMIT;
/** 그 옵션의 1개당 리워드가 옵션 가격(공구가 + 추가금)의 40%를 넘는가 */
const isUnitRewardOver = (reward: number | null, price: number | null) =>
  reward !== null && !!price && reward * 100 > price * REWARD_LIMIT;
/** 40%를 넘은 1개당 리워드 — 옵션 줄이 없으면 상품에 적힌 금액으로 본다 */
function overUnitRewards(item: ContractItem): Array<number> {
  const options = item.options ?? [];
  const rows =
    options.length > 0
      ? options.map((option) => ({
          reward: option.unitReward,
          price: option.salePrice,
        }))
      : [{ reward: item.unitReward, price: item.groupBuyPrice }];
  return rows.flatMap(({ reward, price }) =>
    reward !== null && isUnitRewardOver(reward, price) ? [reward] : []
  );
}
export const isRewardOver = (
  item: ContractItem,
  option?: { unitReward: number | null; salePrice: number | null }
) => {
  if (item.rewardRate !== null) return item.rewardRate > REWARD_LIMIT;
  return option
    ? isUnitRewardOver(option.unitReward, option.salePrice)
    : overUnitRewards(item).length > 0;
};
export const isPeriodOver = (detail: AdminContractDetail) =>
  (detail.contract.days ?? 0) > PERIOD_LIMIT;
export const isFixedFeeOver = (fee: ContractFixedFee) =>
  (fee.amount ?? 0) > FIXED_FEE_LIMIT;

function isStartFar(detail: AdminContractDetail) {
  const { startAt } = detail.contract;
  const { requestedAt } = detail.review;
  return (
    !!startAt &&
    !!requestedAt &&
    parseServerDateTime(startAt).isAfter(
      parseServerDateTime(requestedAt).add(START_AHEAD_LIMIT, "day")
    )
  );
}

export function reviewChecks(detail: AdminContractDetail): Array<ReviewCheck> {
  const checks: Array<ReviewCheck> = [];
  detail.items.forEach((item) => {
    const name = item.productName ?? "상품";
    if (isDiscountOver(item)) {
      checks.push({
        key: `discount-${item.contractItemId}`,
        label: "할인율",
        name,
        value: `${discountRate(item)}%`,
        reason: `${DISCOUNT_LIMIT}%를 넘음`,
        jump: `item-${item.contractItemId}`,
      });
    }
    if (isRewardOver(item)) {
      const isRate = item.rewardRate !== null;
      checks.push({
        key: `reward-${item.contractItemId}`,
        label: isRate ? "리워드율" : "리워드",
        name,
        value: isRate
          ? formatPercent(item.rewardRate)
          : `1개당 ${rewardRangeText(overUnitRewards(item))}`,
        reason: isRate
          ? `${REWARD_LIMIT}%를 넘음`
          : `공구가의 ${REWARD_LIMIT}%를 넘음`,
        jump: `item-${item.contractItemId}`,
      });
    }
  });
  if (isPeriodOver(detail)) {
    checks.push({
      key: "period",
      label: "공구 기간",
      value: `${detail.contract.days}일`,
      reason: `${PERIOD_LIMIT}일을 넘음`,
      jump: "period",
    });
  }
  if (isStartFar(detail)) {
    checks.push({
      key: "start",
      label: "공구 시작",
      value: monthDayTime(detail.contract.startAt),
      reason: `검토 요청 뒤 ${START_AHEAD_LIMIT}일을 넘음`,
      jump: "period",
    });
  }
  if (isFixedFeeOver(detail.fixedFee)) {
    checks.push({
      key: "fee",
      label: "원고료(고정 지급)",
      value: formatKRW(detail.fixedFee.amount),
      reason: "100만원을 넘음",
      jump: "fee",
    });
  }
  detail.productNotices.forEach((notice) => {
    if (notice.noticeTypeOverridden) {
      checks.push({
        key: `notice-${notice.productId}`,
        label: "고시 양식",
        name: notice.productName,
        value: notice.noticeTypeLabel,
        reason: "브랜드가 직접 고름",
        productId: notice.productId,
      });
    }
    const vague = notice.items.filter((entry) =>
      SEE_DETAIL_PAGE.test(entry.value)
    );
    if (vague.length > 0) {
      checks.push({
        key: `vague-${notice.productId}`,
        label: "고시 내용",
        name: notice.productName,
        value: `${vague.length}개 항목`,
        reason: `상세페이지 참조로 적음 · ${vague.map((entry) => entry.label).join(", ")}`,
        jump: `notice-${notice.productId}`,
      });
    }
  });
  return checks;
}

/** 서명 기한이 지났는가 — 이용 정지로 멈춘 동안은 지나지 않는다 */
export function isSignatureOverdue(detail: AdminContractDetail): boolean {
  const { deadlineAt } = detail.signature;
  return (
    !!deadlineAt &&
    !detail.contract.signatureDeadlinePaused &&
    parseServerDateTime(deadlineAt).isBefore(dayjs())
  );
}

export const isStartPast = (startAt: string | null) =>
  !!startAt && parseServerDateTime(startAt).isBefore(dayjs());

/** 이력에서 그 일을 한 사람(가장 나중 것) */
export function actorOf(detail: AdminContractDetail, eventType: string) {
  return detail.history
    .filter((entry) => entry.eventType === eventType)
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))[0]
    ?.actorDisplayName;
}

/** 「A · B」 — 빈 값은 뺀다 */
export const joinDot = (
  ...parts: Array<string | number | null | undefined | false>
) => parts.filter(Boolean).join(" · ");

export function secondaryUseText({ content }: AdminContractDetail): string {
  if (!content.secondaryUseAllowed) return "허용 안 함";
  return joinDot(
    "허용",
    content.secondaryUsePeriodType === "UNLIMITED"
      ? "무기한"
      : content.secondaryUseMonths && `${content.secondaryUseMonths}개월`
  );
}

/** 「무료」 · 「30,000원」 — 비용을 내려 주지 않는 서버면 null */
export function sampleFeeText({ content }: AdminContractDetail) {
  if (content.sampleFee === undefined) return null;
  return content.sampleFee ? formatKRW(content.sampleFee) : "무료";
}

export function sampleText(detail: AdminContractDetail): string {
  const { content } = detail;
  if (content.sampleProvided === null) return "–";
  return content.sampleProvided
    ? joinDot(
        "제공",
        content.sampleComposition || "구성은 따로 정하지 않음",
        sampleFeeText(detail)
      )
    : "제공 안 함";
}

/**
 * 양식 v1.9로 만든 계약인가(AJ-69) — 서버가 생성본에 남긴 양식 버전으로 안다.
 * 그 앞 판의 계약은 정한 값과 글을 그대로 보인다.
 */
export const isV19 = (detail: AdminContractDetail) =>
  detail.documents.some(
    ({ type, templateVersion }) =>
      type === "GENERATED_DRAFT" && /^v?1\.9$/.test(templateVersion ?? "")
  );

const TAX_TYPE_LABEL: Record<CreatorTaxType, string> = {
  GENERAL: "일반과세자 · 세금계산서",
  SIMPLIFIED_INVOICE: "간이과세자 · 세금계산서",
  SIMPLIFIED_RECEIPT: "간이과세자 · 현금영수증",
};

/** 「리워드 세금」 — 과세유형을 모르면 사업자가 낼 수 있는 두 가지를 함께 적는다. 상대가 없으면 null */
export function rewardTaxText({ settlement }: AdminContractDetail) {
  const { creatorTaxType, withholdingType, withholdingLabel } = settlement;
  if (creatorTaxType) return TAX_TYPE_LABEL[creatorTaxType];
  if (withholdingType === null) return null;
  return withholdingType === "TAX_INVOICE"
    ? "사업자 · 세금계산서 또는 현금영수증"
    : `비사업자 · ${withholdingLabel ?? "원천징수"}`;
}

/**
 * 원고료 줄의 작은 글 — 지급 시점이 지나 기한이 정해지면 그 날짜, 아니면 지급 시점.
 * 지급했는지는 알 수 없어 기한이 지나면 다시 지급 시점을 적는다(AJ-72).
 */
export function fixedFeeNote({ contract, fixedFee }: AdminContractDetail) {
  if (!fixedFee.amount) return undefined;
  if (CLOSED_LABEL[contract.status]) return "계약이 종료되어 지급되지 않음";
  const { paymentDueDate, paymentBusinessDays, triggerLabel } = fixedFee;
  if (paymentDueDate) {
    const due = toKstDate(parseServerDateTime(paymentDueDate));
    if (!due.isBefore(toKstDate(dayjs()), "day")) {
      return `${due.format("MM.DD")}까지 브랜드가 지급`;
    }
  }
  return [
    triggerLabel,
    paymentBusinessDays && `${paymentBusinessDays}영업일 내에`,
    "브랜드가 지급",
  ]
    .filter(Boolean)
    .join(" ");
}
