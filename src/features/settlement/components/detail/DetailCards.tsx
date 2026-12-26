import {
  policyDaysText,
  usePolicyValues,
} from "@/common/hooks/usePolicyValues";
import Btn from "@/features/contract/components/shared/Btn";
import {
  Axis,
  B,
  CARD_HEAD_BTN_CLASS,
  FieldGrid,
  FLINK_CLASS,
  FRow,
  Hint,
  IBar,
  LTAB_CELL,
  LTAB_FOOT,
  LTAB_HEAD,
  MRowTr,
  Pb,
  StlBadge,
  StlCard,
  TDim,
  TSub,
} from "@/features/settlement/components/shared/StlParts";
import {
  ADJUSTMENT_TONE,
  BREAKDOWN_NOTE,
  BUSINESS_TYPE_LABEL,
  FREIGHT_DIRECTION_NOTE,
  ITEM_STATUS_TONE,
  taxDocumentTone,
} from "@/features/settlement/constants/params";
import { THREAD_PAGE_PATH } from "@/features/thread/constants/params";
import type {
  AmountCount,
  Breakdown,
  FreightAdjustment,
  FreightDirection,
  Payout,
  ReshipFee,
  SettlementDetail,
  TaxDocument,
  Tone,
} from "@/features/settlement/types";
import {
  md,
  mdDue,
  mdhmDue,
  minus,
  periodFull,
  plus,
  rate,
  won,
  ymdhm,
} from "@/features/settlement/utils/format";
import {
  accountText,
  brandInvoicesOf,
  creatorInvoiceOf,
  hasFixedFee,
  hasPendingEvidence,
  isCreatorInvoiceOpen,
} from "@/features/settlement/utils/view";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";

type Detail = SettlementDetail;

// ── 단계 줄 ──────────────────────────────────────────

type StepState = "done" | "current" | "danger" | "skipped" | "future";

/**
 * 시안 정산 개요 머리의 단계 줄 — 주문 종결 › 정산 확인 3영업일 › 조정 협의 › 확정 › 지급.
 * 서버 `stage.current`(REVIEW · ADJUSTMENT · CONFIRMED · PAID)를 따르고, 조정 없이 확정된 회차
 * (`adjustmentSkipped`)는 「조정 협의」에 취소선을 긋는다. 확인 기간 영업일은 서버 정책값
 * (`settlementReviewBusinessDays`) — 못 읽으면 「N영업일」.
 */
function StageLine(props: { detail: Detail }) {
  const { status, stage, rail } = props.detail;
  const { data: policy } = usePolicyValues();
  const adjustState: StepState = stage.adjustmentSkipped ? "skipped" : "done";
  const states: Record<Detail["stage"]["current"], Array<StepState>> = {
    REVIEW: ["done", "current", "future", "future", "future"],
    ADJUSTMENT: ["done", "done", "current", "future", "future"],
    CONFIRMED: [
      "done",
      "done",
      adjustState,
      "done",
      status === "PAYOUT_FAILED" ? "danger" : "current",
    ],
    PAID: ["done", "done", adjustState, "done", "done"],
  };
  const labels = [
    "주문 종결",
    `정산 확인 ${policyDaysText(policy, "settlementReviewBusinessDays")}`,
    "조정 협의",
    rail.confirmReasonLabel ??
      (stage.current === "ADJUSTMENT" ? "확정" : "자동 확정"),
    status === "PAYOUT_FAILED" ? "지급 · 분배 실패" : "지급",
  ];
  return (
    <span className="flex flex-nowrap items-center gap-[5px]">
      {labels.map((label, index) => {
        const state = states[stage.current][index];
        return (
          <span key={index} className="contents">
            {index > 0 && <span className="text-sz-n-300">›</span>}
            <span
              className={cn(
                "whitespace-nowrap",
                state === "done" && "text-sz-n-700",
                state === "current" && "font-semibold text-sz-accent-600",
                state === "danger" && "font-semibold text-sz-danger-text",
                state === "skipped" && "text-sz-n-400 line-through"
              )}
            >
              {state === "done" && "✓ "}
              {label}
            </span>
          </span>
        );
      })}
    </span>
  );
}

// ── 정산 개요 ────────────────────────────────────────

export function OverviewCard(props: { detail: Detail }) {
  const { overview } = props.detail;
  const rows = [
    {
      label: "공구",
      value: (
        <>
          <B>{overview.groupBuyTitle}</B>{" "}
          <TSub className="tabular-nums">· {overview.groupBuyNumber}</TSub>
        </>
      ),
    },
    { label: "브랜드", value: overview.brandName },
    {
      label: "인플루언서",
      value: (
        <>
          {overview.showroomName}{" "}
          <TSub>· {BUSINESS_TYPE_LABEL[overview.creatorBusinessType]}</TSub>
        </>
      ),
    },
    {
      label: "정산 대상 기간",
      value: (
        <span className="tabular-nums">
          {periodFull(overview.periodStartAt, overview.periodEndAt)}
        </span>
      ),
    },
    {
      label: "주문 종결",
      value: (
        <>
          <span className="tabular-nums">{ymdhm(overview.ordersClosedAt)}</span>{" "}
          <TSub>
            · 주문 {won(overview.closedCount)}건 전부 종결 · 정산 생성{" "}
            <span className="tabular-nums">{ymdhm(overview.createdAt)}</span>
          </TSub>
        </>
      ),
    },
  ];
  return (
    <StlCard title="정산 개요" note={<StageLine detail={props.detail} />} flush>
      <FieldGrid rows={rows} />
    </StlCard>
  );
}

// ── 금액 분해 ────────────────────────────────────────

function countLabel(label: string, value: AmountCount): string {
  return value.count > 0 ? `${label} ${value.count}건` : label;
}

/** 「소비자 결제분 · 9건」 — 건수가 0이면 앞말만 */
function noteWithCount(note: string, count: number): string {
  return count > 0 ? `${note} · ${count}건` : note;
}

/**
 * 판매 리워드 칩(기-11) 「확정 거래액 × 리워드율 10%」 — 서버 `breakdown.rewardRateLabel`
 * (율이 하나면 「10%」 · 여럿이면 「상품별」 · 없으면 null)을 그대로 붙인다.
 */
function rewardBasisLabel(detail: Detail): string {
  const label = detail.breakdown.rewardRateLabel;
  return label ? `확정 거래액 × 리워드율 ${label}` : "확정 거래액 × 리워드율";
}

/** 「소비자 결제분 · 교환 8건(소비자 귀책) · 반려 1건」(시안 07b D1) — 0건인 종류는 뺀다 */
function reshipFeeNote(fee: ReshipFee): string {
  return [
    BREAKDOWN_NOTE.reshipFee,
    fee.exchangeCount > 0 && `교환 ${fee.exchangeCount}건(소비자 귀책)`,
    fee.rejectCount > 0 && `반려 ${fee.rejectCount}건`,
    fee.overturnCount > 0 && `사유 번복 ${fee.overturnCount}건`,
  ]
    .filter(Boolean)
    .join(" · ");
}

/**
 * 「귀책 변경 · 소비자 → 브랜드 · 선불 반품 운임 환급 1건(CLM-2981)」(시안 07b D3) — 서버 클레임별 줄을
 * 방향별로 묶는다. 줄이 없으면(옛 정산) 건수만.
 */
function freightNote(freight: FreightAdjustment): string {
  if (freight.items.length === 0) {
    return noteWithCount(BREAKDOWN_NOTE.freightAdjustment, freight.count);
  }
  const directions: Array<FreightDirection> = [
    "REFUND_CONSUMER",
    "CHARGE_CONSUMER",
  ];
  const groups = directions.flatMap((direction) => {
    const items = freight.items.filter((item) => item.direction === direction);
    if (items.length === 0) return [];
    const note = FREIGHT_DIRECTION_NOTE[direction];
    const numbers = items
      .map((item) => item.claimNumber)
      .filter((value): value is string => Boolean(value));
    const suffix = numbers.length > 0 ? `(${numbers.join(", ")})` : "";
    return [`${note.direction} · ${note.action} ${items.length}건${suffix}`];
  });
  return [BREAKDOWN_NOTE.freightAdjustment, ...groups].join(" · ");
}

/** 카드 머리 산식 — 실제로 그려지는 줄만 잇는다(시안 07b D1 · D3) */
function breakdownFormula(detail: Detail): string {
  const { brand } = detail.breakdown;
  const parts = ["확정 거래액 − PG − 플랫폼 − 리워드 − 리워드 부가세"];
  if (brand.consumerDeliveryFee > 0 || brand.reshipFee.amount > 0) {
    parts.push("+ 배송비 · 재발송비(소비자 결제분)");
  }
  if (brand.returnDeductionFee.amount > 0) {
    parts.push("+ 반품 시 차감한 배송비");
  }
  if (brand.freightAdjustment.amount !== 0) {
    parts.push("± 운임 정산(귀책 변경)");
  }
  return `${parts.join(" ")} = 브랜드 수취액`;
}

/** 두 축을 한 카드에 — 브랜드 축과 인플루언서 축이 판매 리워드에서 만난다(요율은 정산 행의 스냅샷) */
export function BreakdownCard(props: { detail: Detail }) {
  const { detail } = props;
  const { brand, creator } = detail.breakdown;
  const deductions = [
    { label: countLabel("취소", brand.cancel), value: brand.cancel },
    { label: countLabel("반품", brand.return), value: brand.return },
    {
      label: countLabel("배송 예외", brand.deliveryException),
      value: brand.deliveryException,
    },
  ].filter((row) => row.value.amount > 0);
  const rewardChanged = brand.originalRewardAmount !== brand.rewardAmount;
  const { returnDeductionFee, freightAdjustment } = brand;
  const isBusiness = creator.businessType === "BUSINESS";
  const withholdingRate = creator.withholding
    ? rate(creator.withholding.incomeRate + creator.withholding.localRate)
    : null;
  return (
    <StlCard
      title="금액 분해"
      note={
        detail.status === "REVIEWING"
          ? "주문 종결 기준 확정 거래액 · 조정이 합의되면 리워드·브랜드 수취액만 바뀐다"
          : breakdownFormula(detail)
      }
      flush
    >
      {/* 카드 폭 640px 미만이면 두 축을 위아래로 쌓는다 — 나란히 두면 금액이 두 줄로 꺾인다 */}
      <div className="@container flex flex-wrap items-start">
        <div className="w-full border-b border-sz-n-200 @min-[640px]:w-1/2 @min-[640px]:border-r @min-[640px]:border-b-0">
          <Axis
            title="브랜드 축"
            sub="확정 거래액 기준 — 총 결제에서 취소·반품·배송 예외 차감"
          />
          <table className="w-full border-collapse text-[12px]">
            <tbody>
              <MRowTr label="총 결제금액" value={won(brand.grossOrderAmount)} />
              {deductions.map((row) => (
                <MRowTr
                  key={row.label}
                  kind="sub"
                  label={row.label}
                  value={minus(row.value.amount)}
                />
              ))}
              <MRowTr
                kind="mid"
                label="확정 거래액"
                value={won(brand.confirmedSalesAmount)}
              />
              <MRowTr
                kind="sub"
                label={
                  <>
                    PG 결제 수수료 <Pb>{pgFeeNote(brand.pgFee)}</Pb>
                  </>
                }
                value={minus(brand.pgFee.amount)}
              />
              <MRowTr
                kind="sub"
                label={
                  <>
                    플랫폼 수수료 <Pb>{platformFeeNote(brand.platformFee)}</Pb>
                  </>
                }
                value={minus(brand.platformFee.amount)}
              />
              <MRowTr
                kind="sub"
                label={
                  <>
                    판매 리워드 <Pb>{rewardBasisLabel(detail)}</Pb>
                    {rewardChanged && (
                      <Pb>합의 · 원래 {won(brand.originalRewardAmount)}</Pb>
                    )}
                  </>
                }
                value={minus(brand.rewardAmount)}
              />
              <MRowTr
                kind="sub"
                label={
                  <>
                    리워드 부가세{" "}
                    <Pb>
                      {rate(brand.rewardVat.rate)} · {BREAKDOWN_NOTE.rewardVat}
                    </Pb>
                  </>
                }
                value={minus(brand.rewardVat.amount)}
              />
              {/* 기-19 · 기-18 · 기-93 — 리워드 부가세 다음, 브랜드 수취액 바로 위(1021 설계서 6-1 줄 순서) */}
              {brand.consumerDeliveryFee > 0 && (
                <MRowTr
                  kind="sub"
                  label={
                    <>
                      + 배송비 <Pb>{BREAKDOWN_NOTE.consumerDeliveryFee}</Pb>
                    </>
                  }
                  value={plus(brand.consumerDeliveryFee)}
                />
              )}
              {brand.reshipFee.amount > 0 && (
                <MRowTr
                  kind="sub"
                  label={
                    <>
                      + 재발송비 <Pb>{reshipFeeNote(brand.reshipFee)}</Pb>
                    </>
                  }
                  value={plus(brand.reshipFee.amount)}
                />
              )}
              {returnDeductionFee.amount > 0 && (
                <MRowTr
                  kind="sub"
                  label={
                    <>
                      + 반품 시 차감한 배송비{" "}
                      <Pb>
                        {BREAKDOWN_NOTE.returnDeductionFee}
                        {returnDeductionFee.count > 0 &&
                          ` ${returnDeductionFee.count}건`}{" "}
                        · 환불에서 차감
                      </Pb>
                    </>
                  }
                  value={plus(returnDeductionFee.amount)}
                />
              )}
              {freightAdjustment.amount !== 0 && (
                <MRowTr
                  kind="sub"
                  label={
                    <>
                      {freightAdjustment.amount < 0 ? "−" : "+"} 운임 정산{" "}
                      <Pb>{freightNote(freightAdjustment)}</Pb>
                    </>
                  }
                  value={
                    freightAdjustment.amount < 0
                      ? minus(-freightAdjustment.amount)
                      : plus(freightAdjustment.amount)
                  }
                />
              )}
              {brand.clawbackAmount > 0 && (
                <>
                  <MRowTr
                    kind="mid"
                    label="차감 전 브랜드 수취액"
                    value={won(brand.payoutBeforeClawback)}
                  />
                  <MRowTr
                    kind="sub"
                    label="이전 회차 차감"
                    value={minus(brand.clawbackAmount)}
                  />
                </>
              )}
              <MRowTr
                kind="tot"
                label="브랜드 수취액"
                value={won(brand.payoutAmount)}
              />
            </tbody>
          </table>
        </div>
        <div className="w-full @min-[640px]:w-1/2">
          <Axis
            title="인플루언서 축"
            sub={
              isBusiness
                ? "사업자 — 원천징수 없이 리워드 + 부가세"
                : `비사업자 — 리워드에서 ${withholdingRate ?? "—"} 원천징수`
            }
          />
          <table className="w-full border-collapse text-[12px]">
            <tbody>
              <MRowTr label="판매 리워드" value={won(creator.rewardAmount)} />
              {/* 리워드 차감은 12-04 G(251a4e5f)로 폐지 — 그 전에 반영된 회차만 이 줄이 보인다 */}
              {creator.clawbackAmount > 0 && (
                <MRowTr
                  kind="sub"
                  label="이전 회차 리워드 차감"
                  value={minus(creator.clawbackAmount)}
                />
              )}
              {isBusiness ? (
                <>
                  <MRowTr
                    kind="sub"
                    label={
                      <>
                        부가세{" "}
                        <Pb>
                          {rate(brand.rewardVat.rate)} ·{" "}
                          {BREAKDOWN_NOTE.creatorVat}
                        </Pb>
                      </>
                    }
                    value={plus(creator.vatAmount)}
                  />
                  <MRowTr
                    kind="sub"
                    label="원천징수"
                    value={<TDim>해당 없음 — 사업자</TDim>}
                  />
                </>
              ) : (
                <MRowTr
                  kind="sub"
                  label={
                    <>
                      원천징수 <Pb>{withholdingRate ?? "—"}</Pb>
                    </>
                  }
                  value={minus(creator.withholding?.amount ?? 0)}
                />
              )}
              <MRowTr
                kind="tot"
                label="인플루언서 실지급액"
                value={won(creator.payoutAmount)}
              />
            </tbody>
          </table>
        </div>
      </div>
    </StlCard>
  );
}

// ── 3자 분배 ─────────────────────────────────────────

const ACCOUNT_CELL = "break-all text-[11px] tabular-nums text-sz-n-500";

/** 지급 상태 옆의 보조줄 — 예정일 · 지급일 · 실패 사유 · 재분배 횟수 */
function payoutMeta(row: Payout): string | null {
  const parts: Array<string> = [];
  if ((row.status === "SCHEDULED" || row.status === "BLOCKED") && row.dueDate) {
    parts.push(`${md(row.dueDate)} 예정`);
  }
  if (row.status === "PAID" && row.paidAt) parts.push(`${md(row.paidAt)}`);
  if (row.status === "FAILED") parts.push(row.failReason ?? row.failCode ?? "");
  if (row.attempt > 0) parts.push(`재분배 ${row.attempt}회`);
  const text = parts.filter(Boolean).join(" · ");
  return text || null;
}

function payoutAccount(row: Payout): ReactNode {
  const text = accountText(row);
  if (!text) {
    return row.payee === "PLATFORM" ? (
      "플랫폼 정산 계좌"
    ) : (
      <TDim>등록 계좌 없음</TDim>
    );
  }
  return (
    <>
      {text}
      {row.accountSource === "CURRENT_PROFILE" && (
        <TDim className="block">회원 정보 현재 계좌</TDim>
      )}
    </>
  );
}

function PayoutStatusCell(props: { row: Payout }) {
  const { row } = props;
  const meta = payoutMeta(row);
  return (
    <>
      {row.status === "NOT_APPLICABLE" ? (
        <TSub>{row.statusLabel}</TSub>
      ) : (
        <StlBadge tone={row.statusTone} hideDot>
          {row.statusLabel}
        </StlBadge>
      )}
      {meta && <TSub className="mt-0.5 block tabular-nums">{meta}</TSub>}
    </>
  );
}

/** 재원 중 확정 거래액 밖의 돈 — 「배송비 · 재발송비 · 차감 배송비」(실제로 있는 줄만) */
function extraInflowLabel(detail: Detail): string {
  const { brand } = detail.breakdown;
  return [
    brand.consumerDeliveryFee !== 0 && "배송비",
    brand.reshipFee.amount !== 0 && "재발송비",
    brand.returnDeductionFee.amount !== 0 && "차감 배송비",
    brand.freightAdjustment.amount !== 0 && "운임 정산",
  ]
    .filter(Boolean)
    .join(" · ");
}

/**
 * PG가 각 수취자에게 직접 지급 — 07b rev.3(기-18 변경)의 배치: 브랜드 + 플랫폼(리워드 + 부가세) + PG = 지급 합계.
 * 리워드는 플랫폼이 지급하는 구조라 인플루언서 실지급은 플랫폼 몫에서 나가는 하위 행이다(합계에 넣지 않는다).
 * 서버는 수취자 행을 따로 내리므로(플랫폼 행 = 수수료 + 부가세 차액 + 차감) 플랫폼 몫 =
 * 플랫폼 행 + 인플루언서 행 + 원천징수로 다시 묶는다 — 합계는 서버 검산(`check.total`)과 같다.
 */
export function DistributionCard(props: { detail: Detail }) {
  const { detail } = props;
  const { payouts } = detail;
  const rowOf = (payee: Payout["payee"]) =>
    payouts?.rows.find((row) => row.payee === payee);
  const brandRow = rowOf("BRAND");
  const creatorRow = rowOf("CREATOR");
  const platformRow = rowOf("PLATFORM");
  const withholding = payouts?.check.withholdingAmount ?? 0;
  const platformShare =
    (platformRow?.amount ?? 0) + (creatorRow?.amount ?? 0) + withholding;
  const extraInflow = payouts
    ? payouts.check.inflowAmount - payouts.check.confirmedSalesAmount
    : 0;
  const { brand, creator } = detail.breakdown;
  // 플랫폼 행이 리워드 부가세 차액뿐이면 「부가세」 — 수수료 · 차감이 섞이면 「플랫폼」
  const platformOnlyVat =
    (platformRow?.amount ?? 0) === brand.rewardVat.amount - creator.vatAmount;
  // 플랫폼 행이 0원(해당 없음)이면 그 몫은 인플루언서 지급뿐이라 인플루언서 행 상태를 따른다
  const platformStatusRow =
    platformRow?.status === "NOT_APPLICABLE" && creatorRow
      ? creatorRow
      : platformRow;
  return (
    <StlCard
      title="3자 분배"
      note={
        <>
          PG에서 각 수취자에게 <b className="font-semibold">직접</b> 지급 —
          플랫폼이 대금을 보관하지 않는다
        </>
      }
      flush
    >
      <table className="w-full table-fixed border-collapse text-[12px]">
        <colgroup>
          <col />
          <col style={{ width: 118 }} />
          <col style={{ width: 196 }} />
          <col style={{ width: 172 }} />
        </colgroup>
        <thead>
          <tr>
            <th className={LTAB_HEAD}>수취자</th>
            <th className={cn(LTAB_HEAD, "text-right")}>지급 금액</th>
            <th className={LTAB_HEAD}>지급 계좌</th>
            <th className={LTAB_HEAD}>지급 상태</th>
          </tr>
        </thead>
        <tbody className="[&>tr:first-child>td]:border-t-0">
          {payouts ? (
            <>
              {brandRow && (
                <tr>
                  <td className={LTAB_CELL}>
                    {brandRow.payeeName} <TSub>{brandRow.payeeLabel}</TSub>
                  </td>
                  <td className={cn(LTAB_CELL, "text-right tabular-nums")}>
                    {won(brandRow.amount)}
                  </td>
                  <td className={cn(LTAB_CELL, ACCOUNT_CELL)}>
                    {payoutAccount(brandRow)}
                  </td>
                  <td className={LTAB_CELL}>
                    <PayoutStatusCell row={brandRow} />
                  </td>
                </tr>
              )}
              {platformRow && (
                <tr>
                  <td className={LTAB_CELL}>
                    {platformRow.payeeName}{" "}
                    <TSub>{platformRow.payeeLabel} · 리워드 + 부가세</TSub>
                  </td>
                  <td className={cn(LTAB_CELL, "text-right tabular-nums")}>
                    {won(platformShare)}
                  </td>
                  <td className={cn(LTAB_CELL, ACCOUNT_CELL)}>
                    {payoutAccount(platformRow)}
                  </td>
                  <td className={LTAB_CELL}>
                    {platformStatusRow && (
                      <PayoutStatusCell row={platformStatusRow} />
                    )}
                  </td>
                </tr>
              )}
              {creatorRow && (
                <tr>
                  <td className={cn(LTAB_CELL, "pl-6")}>
                    <TDim>└</TDim> {creatorRow.payeeName}{" "}
                    <TSub>{creatorRow.payeeLabel} · 플랫폼 몫에서 지급</TSub>
                  </td>
                  <td
                    className={cn(
                      LTAB_CELL,
                      "text-right tabular-nums text-sz-n-600"
                    )}
                  >
                    {won(creatorRow.amount)}
                  </td>
                  <td className={cn(LTAB_CELL, ACCOUNT_CELL)}>
                    {payoutAccount(creatorRow)}
                  </td>
                  <td className={LTAB_CELL}>
                    <PayoutStatusCell row={creatorRow} />
                  </td>
                </tr>
              )}
              <tr>
                <td className={LTAB_CELL}>
                  PG사 <TSub>결제 수수료</TSub>
                </td>
                <td className={cn(LTAB_CELL, "text-right tabular-nums")}>
                  {won(payouts.pgFeeAmount)}
                </td>
                <td className={cn(LTAB_CELL, "text-[11px] text-sz-n-500")}>
                  결제금 선차감
                </td>
                <td className={LTAB_CELL}>
                  <TSub>자동 차감</TSub>
                </td>
              </tr>
            </>
          ) : (
            <tr>
              <td
                colSpan={4}
                className="px-3.5 py-[30px] text-center text-sz-n-500"
              >
                {detail.status === "ADJUSTING"
                  ? "확정 후 표시"
                  : "자동 확정 후 표시"}{" "}
                <TSub>
                  —{" "}
                  {detail.status === "ADJUSTING"
                    ? "조정 협의가 끝나 확정되어야 지급 일정과 계좌가 정해집니다"
                    : "확인 기간이 끝나야 지급 일정과 계좌가 정해집니다"}
                </TSub>
              </td>
            </tr>
          )}
        </tbody>
        {payouts && (
          <tfoot>
            <tr>
              <td className={LTAB_FOOT}>지급 합계</td>
              <td className={cn(LTAB_FOOT, "text-right tabular-nums")}>
                {won(payouts.check.total)}
              </td>
              <td
                className={cn(LTAB_FOOT, "text-[11px] text-sz-n-500")}
                colSpan={2}
              >
                브랜드 + 플랫폼 + PG = 확정 거래액{" "}
                {won(payouts.check.confirmedSalesAmount)}
                {extraInflow !== 0 && (
                  <>
                    {" "}
                    {extraInflow > 0 ? "+" : "−"} {extraInflowLabel(detail)}{" "}
                    {won(Math.abs(extraInflow))}
                  </>
                )}{" "}
                <TDim>
                  (인플루언서 {won(creatorRow?.amount ?? 0)}
                  {withholding > 0 && <> + 원천징수 {won(withholding)}</>}
                  {(platformRow?.amount ?? 0) > 0 && (
                    <>
                      {" "}
                      + {platformOnlyVat ? "부가세" : "플랫폼"}{" "}
                      {won(platformRow?.amount ?? 0)}
                    </>
                  )}{" "}
                  = 플랫폼 몫)
                </TDim>
                {!payouts.check.balanced && (
                  <span className="mt-0.5 block text-sz-danger-text">
                    검산 불일치 — 개발팀에 확인해 주세요
                  </span>
                )}
              </td>
            </tr>
          </tfoot>
        )}
      </table>
    </StlCard>
  );
}

// ── 차감 반영(D3-b) · 조정 내역(D4-b) ────────────────

export function ClawbackAppliedCard(props: { detail: Detail }) {
  return (
    <StlCard
      title="차감 반영"
      note="이전 정산 뒤 환불된 건 · 이번 회차에서 자동 차감"
    >
      {props.detail.clawbacksApplied.map((item) => (
        <div key={item.clawbackNumber}>
          <FRow
            label={<span className="tabular-nums">{item.clawbackNumber}</span>}
          >
            {[item.productName, item.orderNumber].filter(Boolean).join(" · ")}
            {(item.productName || item.orderNumber) && " · "}
            {item.reasonLabel}{" "}
            {item.originSettlementNumber && (
              <TSub>· 원 정산 {item.originSettlementNumber}</TSub>
            )}
          </FRow>
          <FRow label="차감액">
            브랜드 수취액{" "}
            <B className="tabular-nums">{minus(item.brandAmount)}</B>원
            {/* 리워드 차감은 12-04 G로 폐지 — 그 전에 반영된 건만 리워드 몫이 있다 */}
            {item.creatorAmount > 0 && (
              <>
                {" "}
                · 리워드{" "}
                <B className="tabular-nums">{minus(item.creatorAmount)}</B>원
              </>
            )}{" "}
            <TSub>· 위 금액 분해에 이미 반영</TSub>
          </FRow>
        </div>
      ))}
    </StlCard>
  );
}

/**
 * 20b 이슈 스레드 링크 — 소통 스레드 화면이 `?threadId=` 딥링크로 그 스레드를 연다.
 * 다른 상세(계약 · 공구)의 스레드 링크처럼 같은 탭으로 간다(「↗」는 다른 화면으로 간다는 표시).
 */
export function ThreadLink(props: { threadId: number }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      className={cn(FLINK_CLASS, "ml-3 shrink-0 text-[12px]")}
      onClick={() => navigate(`${THREAD_PAGE_PATH}?threadId=${props.threadId}`)}
    >
      이슈 스레드 열기 ↗
    </button>
  );
}

/** 대화는 이슈 스레드에, 금액의 흐름은 여기 — 운영자는 금액을 정하지 않는다(§42) */
export function AdjustmentCard(props: { detail: Detail }) {
  const { adjustment } = props.detail;
  if (!adjustment) return null;
  const proposals = [...adjustment.proposals].sort((a, b) => a.seq - b.seq);
  const latest = proposals[proposals.length - 1];
  // 지금 금액이 원래 리워드 그대로면(협의 중 · 만료 · 철회) 분해의 실지급 · 브랜드 수취액이 곧 원래 금액이다
  const { brand, creator } = props.detail.breakdown;
  const showsOriginal = brand.rewardAmount === adjustment.originalRewardAmount;
  // 「소연_쇼룸 응답 대기」(시안 D4-b · 20b 카드) — 마지막 제안의 상대가 답할 차례
  const responder =
    adjustment.status === "OPEN" && latest?.status === "PENDING"
      ? latest.proposerType === "SELLER"
        ? props.detail.overview.showroomName
        : props.detail.overview.brandName
      : null;
  return (
    <StlCard
      title="조정 내역"
      note="양측 합의로만 바뀜 · 운영자는 금액을 정하지 않음"
      extra={
        adjustment.threadId ? (
          <ThreadLink threadId={adjustment.threadId} />
        ) : undefined
      }
    >
      <FRow label="원래 금액">
        리워드{" "}
        <span className="tabular-nums">
          {won(adjustment.originalRewardAmount)}
        </span>
        원
        {showsOriginal ? (
          <>
            {" "}
            · 실지급{" "}
            <span className="tabular-nums">{won(creator.payoutAmount)}</span> ·
            브랜드 수취액{" "}
            <span className="tabular-nums">{won(brand.payoutAmount)}</span>
          </>
        ) : (
          <TSub> · 조정 가능 상한 {won(adjustment.maxRewardAmount)}원</TSub>
        )}
      </FRow>
      {proposals.map((proposal) => (
        <FRow
          key={proposal.proposalId}
          label={proposal.seq === 1 ? "조정 요청" : "다른 금액 제안"}
        >
          {proposal.proposerName} ·{" "}
          <span className="tabular-nums">{md(proposal.proposedAt)}</span> →
          리워드 <B className="tabular-nums">{won(proposal.rewardAmount)}</B>원
          {proposal.reason && <TSub> · {proposal.reason}</TSub>}
        </FRow>
      ))}
      <FRow label="진행">
        <StlBadge tone={ADJUSTMENT_TONE[adjustment.status]} hideDot>
          {responder ? `${responder} 응답 대기` : adjustment.statusLabel}
        </StlBadge>{" "}
        {adjustment.status === "OPEN" ? (
          <TSub>
            · 합의 기한{" "}
            <span className="tabular-nums">
              {mdhmDue(adjustment.deadlineAt)}
            </span>
            {adjustment.remainingBusinessDays !== null &&
              ` · ${adjustment.remainingBusinessDays}영업일 남음`}{" "}
            · 지나면 원래 금액으로 확정
          </TSub>
        ) : (
          <TSub>
            · 확정 리워드{" "}
            <span className="tabular-nums">
              {won(
                adjustment.finalRewardAmount ??
                  adjustment.agreedRewardAmount ??
                  adjustment.originalRewardAmount
              )}
            </span>
            원
            {adjustment.closedAt && (
              <>
                {" "}
                ·{" "}
                <span className="tabular-nums">
                  {md(adjustment.closedAt)}
                </span>{" "}
                종결
              </>
            )}
          </TSub>
        )}
      </FRow>
    </StlCard>
  );
}

// ── 증빙(MVP 수동) ───────────────────────────────────

interface EvidenceRow {
  key: string;
  title: string;
  direction: string;
  amounts: ReactNode;
  badge: { label: string; tone: Tone };
  meta: string | null;
  action: "verify" | "register" | null;
  /** 등록된 파일이 있다 — [보기](증빙 다운로드 · 어-23) */
  viewable: boolean;
}

/** 발행 방식이 없는 옛 응답 — 원천징수영수증만 시스템이 만든다(서버 issueMethodOf와 같은 규칙) */
function defaultIssueMethod(doc: TaxDocument): "SYSTEM" | "MANUAL" {
  return doc.type === "WITHHOLDING_RECEIPT" ? "SYSTEM" : "MANUAL";
}

/** PG 결제 수수료 칩 「3.0% 잠정」 — 요율이 PG 계약 확정 전이면(pgFee.provisional · 어-19) */
function pgFeeNote(fee: Breakdown["brand"]["pgFee"]): string {
  return fee.provisional ? `${rate(fee.rate)} 잠정` : rate(fee.rate);
}

/** 플랫폼 수수료 칩 「베타 0% · 정상 2%」 — 정상 요율(normalRate · 어-19)과 다를 때만 둘 다 */
function platformFeeNote(fee: Breakdown["brand"]["platformFee"]): string {
  if (fee.normalRate === null || fee.normalRate === undefined) {
    return rate(fee.rate);
  }
  return fee.normalRate === fee.rate
    ? rate(fee.rate)
    : `베타 ${rate(fee.rate)} · 정상 ${rate(fee.normalRate)}`;
}

function documentMeta(doc: TaxDocument): string | null {
  const isCashReceipt = doc.type === "CREATOR_CASH_RECEIPT";
  switch (doc.status) {
    case "SUBMITTED":
      // 12-09 · 12-10 — 세금계산서 · 현금영수증 모두 파일로 낸다. 현금영수증은 브랜드가 확인한다(운영팀 조회만)
      return isCashReceipt
        ? `${md(doc.submittedAt)} 파일 제출 · 브랜드 확인 대기(2영업일 지나면 자동 확인)`
        : `${md(doc.submittedAt)} 파일 제출`;
    case "REJECTED":
      return `${doc.rejectReasonLabel ?? "반려"}${isCashReceipt ? "(브랜드 반려)" : ""} · 재제출 대기`;
    case "PENDING_INPUT":
      // 현금영수증은 지급 뒤 5일 안에 낸다(12.22 S-4) — 기한이 지나면 서버가 라벨을 「미제출」로 바꾼다
      if (isCashReceipt && doc.dueDate) {
        return doc.submitOverdue
          ? `제출 기한 ${mdDue(doc.dueDate)} 지남`
          : `인플루언서 제출 대기 · ${mdDue(doc.dueDate)}까지`;
      }
      return isCashReceipt ? "인플루언서 제출 대기" : "인플루언서 입력 대기";
    case "VERIFIED":
      // 현금영수증 — 어드민 응답에는 confirmedBy(BRAND · AUTO)가 없다. 서버는 브랜드가 확인하면 verifiedBy에
      // 판매자 id를, 자동 확인이면 null을 남기고 id가 있으면 이름을 늘 채운다(AdminOperatorResolver.namesOf) —
      // 이름이 있으면 브랜드 확인, 없으면 자동 확인이다. 이름 자체는 운영자가 아니라서 적지 않는다
      if (isCashReceipt) {
        return `${md(doc.verifiedAt)} ${doc.verifiedByName ? "브랜드 확인" : "자동 확인"}`;
      }
      // 시안 「09.05 · 김운영 등록」 — 확인 처리자(verifiedByName · 어-23)가 있으면 이름까지
      return doc.verifiedByName
        ? `${md(doc.verifiedAt)} · ${doc.verifiedByName} 확인`
        : `${md(doc.verifiedAt)} 확인`;
    case "PENDING_ISSUE":
      // 발행 방식(issueMethod · C10) — 시스템이 만드는 문서(원천징수영수증)만 「생성 중」
      return (doc.issueMethod ?? defaultIssueMethod(doc)) === "SYSTEM"
        ? "시스템 생성 중"
        : `기한 ${md(doc.dueDate)}`;
    case "ISSUED":
      return [
        doc.approvalNumber && `승인번호 ${doc.approvalNumber}`,
        doc.issuedDate && `${md(doc.issuedDate)} 발행`,
      ]
        .filter(Boolean)
        .join(" · ");
    case "GENERATED":
      return doc.issuedDate ? `${md(doc.issuedDate)} 생성` : null;
    default:
      return null;
  }
}

/**
 * 증빙 줄 제목 · 방향(시안 07b D1-b · D6 · D7) — 「세금계산서 (정발행) · 민재_셀렉트 → 플랫폼」 ·
 * 「세금계산서 · 플랫폼 → 퓨어랩」 · 「원천징수영수증 · 시스템 생성 → 글로우_지민」.
 * 시안에 없는 유형(수정세금계산서)은 서버 라벨 · 방향 그대로.
 */
function documentTitle(
  doc: TaxDocument,
  detail: Detail
): { title: string; direction: string } {
  const { showroomName, brandName } = detail.overview;
  switch (doc.type) {
    case "CREATOR_TAX_INVOICE":
      // 공급받는자 = 공구 브랜드(2026-12-08) — 플랫폼이 아니다
      return {
        title: "세금계산서 (정발행)",
        direction: `${showroomName} → ${brandName}`,
      };
    case "CREATOR_CASH_RECEIPT":
      // 간이과세자(세금계산서 발급 불가) — 확인 주체가 브랜드라 운영팀은 상태만 본다(12-10)
      return {
        title: "지출증빙용 현금영수증",
        direction: `${showroomName} → ${brandName} · 브랜드 확인`,
      };
    case "BRAND_TAX_INVOICE":
      return { title: "세금계산서", direction: `플랫폼 → ${brandName}` };
    case "WITHHOLDING_RECEIPT":
      return {
        title: doc.typeLabel,
        direction: `시스템 생성 → ${showroomName}`,
      };
    default:
      return {
        title: doc.typeLabel,
        direction: `${doc.direction} · ${doc.counterpartyName}`,
      };
  }
}

function documentRow(doc: TaxDocument, detail: Detail): EvidenceRow {
  const amounts =
    doc.type === "CREATOR_CASH_RECEIPT" ? (
      // 리워드 전액 · 부가세를 나누지 않는다(백엔드 12-10 2-2)
      <>
        금액 <b>{won(doc.totalAmount)}원</b>
      </>
    ) : doc.type === "WITHHOLDING_RECEIPT" ? (
      <>
        지급액 <b>{won(doc.supplyAmount)}원</b> · 원천징수{" "}
        <b>{won(detail.breakdown.creator.withholding?.amount ?? 0)}원</b>
      </>
    ) : (
      <>
        공급가 <b>{won(doc.supplyAmount)}원</b> · 부가세{" "}
        <b>{won(doc.vatAmount)}원</b>
      </>
    );
  return {
    key: String(doc.documentId),
    ...documentTitle(doc, detail),
    amounts,
    badge: { label: doc.statusLabel, tone: taxDocumentTone(doc) },
    meta: documentMeta(doc),
    action: doc.actions.canVerify
      ? "verify"
      : doc.actions.canRegister
        ? "register"
        : null,
    // 파일이 없으면 서버가 409(SETTLEMENT_TAX_INVOICE_NOT_ISSUED) — 파일명이 있는 행에만 단다
    viewable: Boolean(doc.fileName),
  };
}

function evidenceHint(detail: Detail): ReactNode {
  const isBusiness = detail.overview.creatorBusinessType === "BUSINESS";
  if (hasPendingEvidence(detail)) {
    const invoiceHeld = isCreatorInvoiceOpen(creatorInvoiceOf(detail));
    const brandPending = brandInvoicesOf(detail).some(
      (doc) => doc.status === "PENDING_ISSUE"
    );
    return (
      <>
        {invoiceHeld && (
          <>
            인플루언서 건은 <b>세금계산서 확인 전 지급 보류</b>입니다.{" "}
          </>
        )}
        {brandPending && (
          <>
            브랜드 건은 지급과 무관하며 <b>공급일 다음 달 10일</b>까지
            발행합니다 — 등록하면 파트너센터 [다운로드]가 열립니다.
          </>
        )}
      </>
    );
  }
  // 간이과세자(세금계산서 발급 불가) — 인플루언서 세금계산서 대신 지급 뒤 현금영수증을 받는다(12.20 S-1)
  if (detail.taxDocuments.some((doc) => doc.type === "CREATOR_CASH_RECEIPT")) {
    return (
      <>
        현금영수증은 <b>지급이 끝난 뒤</b> 인플루언서가 올리고{" "}
        <b>브랜드가 확인</b>합니다 — 운영팀은 상태만 봅니다. 브랜드 세금계산서는
        운영팀이 <b>홈택스에서 발행해 등록</b>합니다.
      </>
    );
  }
  if (isBusiness) {
    return (
      <>
        두 건 모두 <b>홈택스에서 수동 발행</b>된 것을 운영팀이 확인·등록했습니다
        — 인플루언서 건은 세금계산서 파일 확인, 브랜드 건은 발행본 등록. 등록 후
        스튜디오 · 파트너센터의 [다운로드]가 열립니다.
      </>
    );
  }
  const withholding = detail.breakdown.creator.withholding;
  const brandIssued = brandInvoicesOf(detail).some(
    (doc) => doc.status === "ISSUED"
  );
  return (
    <>
      리워드는 <b>플랫폼이 지급</b>합니다 —{" "}
      {withholding
        ? rate(withholding.incomeRate + withholding.localRate)
        : "원천세"}
      는 플랫폼이 다음 달 10일까지 신고·납부합니다. 원천징수영수증은 지급 완료
      시 <b>시스템이 PDF로 생성</b>하고, 브랜드 세금계산서는 운영팀이{" "}
      <b>홈택스에서 발행해 등록</b>
      {brandIssued ? "했습니다" : "합니다"}(MVP · 외부 발행 서비스 없음).
    </>
  );
}

/**
 * 카드 머리(시안 07b D1-b · D6 · D7) — 비사업자 회차는 플랫폼이 리워드 지급자라 원천징수영수증을 시스템이
 * 만든다(「증빙 N건 자동 발행」). 사업자 회차는 인플루언서 세금계산서를 홈택스에서 손으로 주고받는다.
 * 회차 단위 문구라 사업자 여부로 가른다 — 문서별 발행 방식(issueMethod)은 줄 메타가 쓴다.
 */
function evidenceNote(detail: Detail): string {
  return detail.overview.creatorBusinessType === "INDIVIDUAL"
    ? `플랫폼이 리워드 지급자 · 증빙 ${detail.taxDocuments.length}건 자동 발행`
    : "MVP — 외부 발행 서비스 없음 · 홈택스 수동";
}

export function EvidenceCard(props: {
  detail: Detail;
  onVerify: (doc: TaxDocument) => void;
  onRegister: (doc: TaxDocument) => void;
  /** [보기] — 증빙 파일 내려받기(GET …/tax-documents/{documentId}/download · 어-23) */
  onView: (doc: TaxDocument) => void;
  /** 내려받는 중인 문서 */
  viewingDocumentId: number | null;
}) {
  const { detail, onVerify, onRegister, onView, viewingDocumentId } = props;
  const rows = detail.taxDocuments.map((doc) => ({
    doc,
    row: documentRow(doc, detail),
  }));
  return (
    <StlCard title="증빙" note={evidenceNote(detail)}>
      {rows.map(({ doc, row }) => (
        <IBar
          key={row.key}
          className="mt-2 first:mt-0"
          items={[
            <b key="title">{row.title}</b>,
            row.direction,
            row.amounts,
            <>
              <StlBadge tone={row.badge.tone} hideDot>
                {row.badge.label}
              </StlBadge>
              {row.meta && (
                <span className="tabular-nums text-sz-n-500">{row.meta}</span>
              )}
            </>,
          ]}
          action={
            row.viewable || row.action ? (
              <>
                {row.viewable && (
                  <Btn
                    variant="secondary"
                    isLoading={viewingDocumentId === doc.documentId}
                    onClick={() => onView(doc)}
                  >
                    보기
                  </Btn>
                )}
                {row.action === "verify" ? (
                  <Btn variant="primary" onClick={() => onVerify(doc)}>
                    확인
                  </Btn>
                ) : row.action === "register" ? (
                  <Btn variant="secondary" onClick={() => onRegister(doc)}>
                    발행본 등록
                  </Btn>
                ) : null}
              </>
            ) : undefined
          }
        />
      ))}
      <Hint className="mt-3">{evidenceHint(detail)}</Hint>
    </StlCard>
  );
}

// ── 고정 지급비 · 정산 명세 ──────────────────────────

/** 모델 B — 브랜드가 직접 지급해 플랫폼을 지나지 않는다. 계약 조건만 읽기 전용 */
export function FixedFeeCard(props: {
  detail: Detail;
  onOpenContract: (contractId: number) => void;
}) {
  const { fixedFee } = props.detail;
  if (!fixedFee || !hasFixedFee(props.detail)) return null;
  return (
    <StlCard
      title="고정 지급비"
      note="플랫폼을 지나지 않는 돈 · 계약에서 상속 · 읽기 전용"
    >
      <IBar
        items={[
          <>
            계약 금액 <b>{won(fixedFee.amount ?? 0)}원</b>
          </>,
          <>
            지급 시점 <b>{fixedFee.triggerLabel ?? "—"}</b>
          </>,
          "브랜드 직접 지급",
        ]}
        action={
          <button
            type="button"
            className={cn(FLINK_CLASS, "text-[13px]")}
            onClick={() => props.onOpenContract(fixedFee.contractId)}
          >
            계약 상세 보기 ↗
          </button>
        }
      />
      <Hint className="mt-3">
        고정 지급비는 브랜드가 인플루언서에게 <b>직접</b> 지급하므로 플랫폼은
        지급 여부를 알 수 없고 <b>정산 분해에도 넣지 않습니다</b>. 지급 기록은
        계약 관리의 브랜드 자기 신고뿐입니다.
      </Hint>
    </StlCard>
  );
}

/** 합계 행 꼬리 「(재발송비 9건 · 반품 차감 배송비 2건 별도)」(시안 07b D1-b) — 0건인 종류는 뺀다 */
function statementExtra(detail: Detail): string {
  const { reshipFee, returnDeductionFee } = detail.breakdown.brand;
  const parts = [
    reshipFee.count > 0 && `재발송비 ${reshipFee.count}건`,
    returnDeductionFee.count > 0 &&
      `반품 차감 배송비 ${returnDeductionFee.count}건`,
  ].filter(Boolean);
  return parts.length > 0 ? ` (${parts.join(" · ")} 별도)` : "";
}

/** 주문 단위 명세 최근 5건 — 반품 건은 정산 반영액 0(차감 근거가 행 단위로 보인다) */
export function StatementCard(props: {
  detail: Detail;
  isDownloading: boolean;
  onDownload: () => void;
}) {
  const { detail, isDownloading, onDownload } = props;
  const { items } = detail;
  if (items.rows.length === 0) return null;
  const rewardChanged =
    items.footer.itemRewardTotal !== items.footer.rewardAmount;
  return (
    <StlCard
      title="정산 명세"
      note={
        <>
          주문 단위 · 전체 <b className="font-semibold">{won(items.total)}</b>건
          중 최근 {items.rows.length}건 · 반품 건은 정산 반영액 0
        </>
      }
      extra={
        <Btn
          variant="secondary"
          className={CARD_HEAD_BTN_CLASS}
          disabled={!detail.actions.canDownloadStatement}
          isLoading={isDownloading}
          onClick={onDownload}
        >
          명세 다운로드
        </Btn>
      }
      flush
    >
      <table className="w-full border-collapse text-[12px]">
        <thead>
          <tr>
            <th className={LTAB_HEAD}>주문번호</th>
            <th className={LTAB_HEAD}>소비자</th>
            <th className={LTAB_HEAD}>상품 · 옵션</th>
            <th className={cn(LTAB_HEAD, "text-right")}>수량</th>
            <th className={cn(LTAB_HEAD, "text-right")}>결제금액</th>
            <th className={LTAB_HEAD}>상태</th>
            <th className={cn(LTAB_HEAD, "text-right")}>정산 반영액</th>
            <th className={cn(LTAB_HEAD, "text-right")}>리워드</th>
          </tr>
        </thead>
        <tbody className="[&>tr:first-child>td]:border-t-0">
          {items.rows.map((row) => (
            <tr key={row.itemId}>
              <td className={cn(LTAB_CELL, "tabular-nums")}>
                {row.orderNumber}
              </td>
              <td className={LTAB_CELL}>{row.consumerNameMasked}</td>
              <td className={LTAB_CELL}>
                {row.productName}
                {row.optionName && <TSub> · {row.optionName}</TSub>}
              </td>
              <td className={cn(LTAB_CELL, "text-right tabular-nums")}>
                {row.quantity}
                {row.returnedQuantity > 0 && (
                  <TSub className="block">반품 {row.returnedQuantity}</TSub>
                )}
              </td>
              <td className={cn(LTAB_CELL, "text-right tabular-nums")}>
                {won(row.paidAmount)}
              </td>
              <td className={LTAB_CELL}>
                <StlBadge tone={ITEM_STATUS_TONE[row.status]} hideDot>
                  {row.statusLabel}
                </StlBadge>
              </td>
              <td
                className={cn(
                  LTAB_CELL,
                  "text-right tabular-nums",
                  row.settledAmount === 0 && "text-sz-n-400"
                )}
              >
                {won(row.settledAmount)}
              </td>
              <td
                className={cn(
                  LTAB_CELL,
                  "text-right tabular-nums",
                  row.rewardAmount === 0 && "text-sz-n-400"
                )}
              >
                {won(row.rewardAmount)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td className={LTAB_FOOT} colSpan={4}>
              전체 {won(items.total)}건 합계
            </td>
            <td className={cn(LTAB_FOOT, "text-right tabular-nums")}>
              {won(items.footer.paidAmount)}
            </td>
            <td className={cn(LTAB_FOOT, "text-[11px] text-sz-n-500")}>
              반품 {items.returnCount} · 교환 {items.exchangeCount}
              {statementExtra(detail)}
            </td>
            <td className={cn(LTAB_FOOT, "text-right tabular-nums")}>
              {won(items.footer.settledAmount)}
            </td>
            <td className={cn(LTAB_FOOT, "text-right tabular-nums")}>
              {won(items.footer.itemRewardTotal)}
              {rewardChanged && (
                <TSub className="block font-normal">
                  합의 리워드 {won(items.footer.rewardAmount)}
                </TSub>
              )}
            </td>
          </tr>
        </tfoot>
      </table>
    </StlCard>
  );
}
