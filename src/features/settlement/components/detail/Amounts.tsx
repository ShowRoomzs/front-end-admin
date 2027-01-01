import { usePolicyValues } from "@/common/hooks/usePolicyValues";
import type {
  FreightItem,
  SettlementDetail,
} from "@/features/settlement/types";
import {
  minus,
  mdhm,
  rate,
  signed,
  won,
} from "@/features/settlement/utils/format";
import { PanelLink, QuoteBox } from "@/common/components/Panel/StatusBlocks";
import { SETTLEMENT_LIST_PATH } from "@/features/settlement/constants/params";
import type { ReactNode } from "react";

/** 금액 한 줄(37px) — 이름 · 옆 설명 · 금액. 합계 줄은 위에 진한 선 · 14px 굵게 */
export function AmountRow(props: {
  label: string;
  note?: ReactNode;
  value: string;
  isTotal?: boolean;
}) {
  const { label, note, value, isTotal = false } = props;
  return (
    <div
      className={
        isTotal
          ? "flex min-h-[37px] items-center justify-between gap-3 border-t border-sz-n-400 py-1.5 text-[14px] font-semibold text-sz-n-900"
          : "flex min-h-9 items-center justify-between gap-3 border-t border-sz-n-100 py-1.5 text-[12px] text-sz-n-900 first:border-t-0"
      }
    >
      <span className="min-w-0 break-keep">
        {label}
        {note && <span className="ml-2 text-sz-n-600">{note}</span>}
      </span>
      <span className="shrink-0 tabular-nums">{value}</span>
    </div>
  );
}

function AmountGroup(props: { title: string; children: ReactNode }) {
  return (
    <section className="mb-6 last:mb-0">
      <h3 className="mb-1.5 text-[13px] font-semibold leading-6 text-sz-n-900">
        {props.title}
      </h3>
      {props.children}
    </section>
  );
}

/** 운임 정산의 접수번호 — 「CLM-2981 · CLM-2990」 */
function claimNumbers(items: Array<FreightItem>) {
  return items
    .map((item) => item.claimNumber)
    .filter(Boolean)
    .join(" · ");
}

/**
 * 리워드 옆 계산 — %로 서명한 계약은 서명한 비율, 아니면 「1개당 2,060원 × 200개」(AJ-70).
 * 옵션마다 금액이 다르거나 명세가 없으면 「1개당 리워드 × 확정 수량」.
 */
function rewardNote({ breakdown }: SettlementDetail) {
  const { rewardRateLabel, creator, unitRewards } = breakdown;
  if (rewardRateLabel === "상품별") return "상품마다 비율이 다름";
  if (rewardRateLabel) return `확정 거래액의 ${rewardRateLabel}`;
  if (creator.rewardAmount === 0) return undefined;
  const [first, ...others] = unitRewards ?? [];
  if (!first || others.some((row) => row.unitReward !== first.unitReward))
    return "1개당 리워드 × 확정 수량";
  const quantity = others.reduce(
    (sum, row) => sum + row.quantity,
    first.quantity
  );
  return `1개당 ${won(first.unitReward)} × ${quantity.toLocaleString()}개`;
}

/** 확정 거래액 · 인플루언서에게 보낼 금액 | 브랜드에게 보낼 금액(시안 B1). 0원인 줄은 그리지 않는다 */
export function AmountSections(props: { detail: SettlementDetail }) {
  const { overview, breakdown } = props.detail;
  const { brand, creator } = breakdown;
  const isAgreed = brand.rewardAmount !== brand.originalRewardAmount;
  const count = (value: number) => (value > 0 ? `${value}건` : undefined);
  const deductions = [
    { label: "취소", ...brand.cancel },
    { label: "반품", ...brand.return },
    { label: "배송 예외", ...brand.deliveryException },
  ].filter((row) => row.amount !== 0);

  return (
    <div className="grid grid-cols-2 gap-x-10 pb-5 pt-[18px]">
      <div>
        <AmountGroup title="확정 거래액">
          <AmountRow label="총 주문 금액" value={won(brand.grossOrderAmount)} />
          {deductions.map((row) => (
            <AmountRow
              key={row.label}
              label={row.label}
              note={count(row.count)}
              value={minus(row.amount)}
            />
          ))}
          <AmountRow
            isTotal
            label="확정 거래액"
            value={won(brand.confirmedSalesAmount)}
          />
        </AmountGroup>
        <AmountGroup title="인플루언서에게 보낼 금액">
          <AmountRow
            label="리워드"
            note={
              isAgreed
                ? `합의한 금액 · 원래 ${won(brand.originalRewardAmount)}`
                : rewardNote(props.detail)
            }
            value={won(creator.rewardAmount)}
          />
          {creator.clawbackAmount > 0 && (
            <AmountRow
              label="지급 뒤 환불 차감"
              value={minus(creator.clawbackAmount)}
            />
          )}
          {creator.vatAmount > 0 && (
            <AmountRow label="부가세" value={signed(creator.vatAmount)} />
          )}
          <WithholdingRows detail={props.detail} />
          <AmountRow
            isTotal
            label={overview.showroomName}
            value={won(creator.payoutAmount)}
          />
        </AmountGroup>
      </div>
      <AmountGroup title="브랜드에게 보낼 금액">
        <AmountRow
          label="확정 거래액"
          value={won(brand.confirmedSalesAmount)}
        />
        <AmountRow
          label="결제 수수료"
          note={`${rate(brand.pgFee.rate)}${brand.pgFee.provisional ? " · 잠정" : ""}`}
          value={minus(brand.pgFee.amount)}
        />
        <AmountRow
          label="플랫폼 수수료"
          note={
            brand.platformFee.rate === 0
              ? "베타 기간 0%"
              : rate(brand.platformFee.rate)
          }
          value={
            brand.platformFee.amount === 0
              ? won(0)
              : minus(brand.platformFee.amount)
          }
        />
        <AmountRow
          label="인플루언서 리워드"
          value={minus(brand.rewardAmount)}
        />
        {brand.rewardVat.amount > 0 && (
          <AmountRow
            label="리워드 부가세"
            note={rate(brand.rewardVat.rate)}
            value={minus(brand.rewardVat.amount)}
          />
        )}
        {brand.consumerDeliveryFee !== 0 && (
          <AmountRow
            label="배송비"
            note="제주 · 도서산간"
            value={signed(brand.consumerDeliveryFee)}
          />
        )}
        {brand.reshipFee.amount !== 0 && (
          <AmountRow
            label="교환 · 재발송 배송비"
            value={signed(brand.reshipFee.amount)}
          />
        )}
        {brand.returnDeductionFee.amount !== 0 && (
          <AmountRow
            label="반품 시 뺀 배송비"
            note={count(brand.returnDeductionFee.count)}
            value={signed(brand.returnDeductionFee.amount)}
          />
        )}
        {brand.freightAdjustment.amount !== 0 && (
          <AmountRow
            label="반품 책임이 바뀐 배송비"
            note={
              claimNumbers(brand.freightAdjustment.items) ||
              count(brand.freightAdjustment.count)
            }
            value={signed(brand.freightAdjustment.amount)}
          />
        )}
        {brand.clawbackAmount !== 0 && (
          <AmountRow
            label="지급 뒤 환불 차감"
            note={props.detail.clawbacksApplied.map((row) => (
              <span key={row.clawbackNumber} className="mr-2">
                <PanelLink
                  to={`${SETTLEMENT_LIST_PATH}?keyword=${encodeURIComponent(row.clawbackNumber)}`}
                >
                  {row.clawbackNumber}
                </PanelLink>
              </span>
            ))}
            value={minus(brand.clawbackAmount)}
          />
        )}
        {brand.withholdingAmount > 0 && (
          <AmountRow
            label="원천세로 낼 돈"
            note="인플루언서에게서 뗀 세금"
            value={signed(brand.withholdingAmount)}
          />
        )}
        <AmountRow
          isTotal
          label={overview.brandName}
          value={won(brand.depositAmount)}
        />
      </AmountGroup>
    </div>
  );
}

/** 비사업자만 뗀다 */
function WithholdingRows(props: { detail: SettlementDetail }) {
  const { businessType, withholding } = props.detail.breakdown.creator;
  if (businessType === "BUSINESS") {
    return <AmountRow label="원천징수" note="사업자는 없음" value={won(0)} />;
  }
  if (!withholding) return null;
  return (
    <>
      <AmountRow
        label="소득세"
        note={rate(withholding.incomeRate)}
        value={minus(withholding.incomeTaxAmount)}
      />
      <AmountRow
        label="지방소득세"
        note={rate(withholding.localRate)}
        value={minus(withholding.localTaxAmount)}
      />
    </>
  );
}

/** 조정 협의(시안 C2) — 원래 금액과 제안마다 두 쪽 금액, 그 아래 적은 이유 */
export function AdjustmentSection(props: { detail: SettlementDetail }) {
  const { adjustment, breakdown } = props.detail;
  const { data: policy } = usePolicyValues();
  if (!adjustment) return null;
  const { brand } = breakdown;
  const proposals = [...adjustment.proposals].sort((a, b) => a.seq - b.seq);
  // 원래 금액의 브랜드 몫 = 지금 몫에서 리워드가 바뀐 만큼 되돌린 값
  const originalBrandAmount =
    brand.payoutAmount + brand.rewardAmount - adjustment.originalRewardAmount;
  const nameOf = (proposal: (typeof proposals)[number]) =>
    `${proposal.proposerName}의 ${proposal.seq === 1 ? "요청" : "제안"}`;
  // 리워드 부가세가 있는 옛 정산은 리워드 차이만으로 계산할 수 없다
  const canShowBrand = brand.rewardVat.amount === 0;
  const days = policy?.adjustmentDeadlineBusinessDays;

  return (
    <section className="border-b border-sz-n-200 pb-5 pt-[18px]">
      <h3 className="mb-1 text-[13px] font-semibold leading-6 text-sz-n-900">
        조정 협의
        {adjustment.status !== "OPEN" && (
          <small className="ml-2 text-[12px] font-normal text-sz-n-600">
            {adjustment.status === "AGREED"
              ? "합의한 금액으로 확정"
              : adjustment.status === "WITHDRAWN"
                ? "요청을 거둬 원래 금액으로 확정"
                : `${days ? `${days}영업일 내에 ` : ""}합의하지 못해 원래 금액으로 확정`}
          </small>
        )}
      </h3>
      <table className="w-full text-[12px] text-sz-n-900">
        <thead className="text-sz-n-600">
          <tr>
            <th className="h-9" aria-label="구분" />
            <th className="w-[182px] text-right font-normal">
              인플루언서 리워드
            </th>
            <th className="w-[182px] text-right font-normal">브랜드에게</th>
          </tr>
        </thead>
        <tbody className="tabular-nums [&_td]:h-10 [&_td]:border-t [&_td]:border-sz-n-100">
          <tr>
            <td>원래 금액</td>
            <td className="text-right">
              {won(adjustment.originalRewardAmount)}
            </td>
            <td className="text-right">
              {canShowBrand ? won(originalBrandAmount) : "—"}
            </td>
          </tr>
          {proposals.map((proposal) => (
            <tr key={proposal.proposalId}>
              <td>{nameOf(proposal)}</td>
              <td className="text-right">{won(proposal.rewardAmount)}</td>
              <td className="text-right">
                {won(proposal.preview.brandPayoutAmount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 grid grid-cols-2 gap-x-8 gap-y-3">
        {proposals
          .filter((proposal) => proposal.reason)
          .map((proposal) => (
            <div key={proposal.proposalId}>
              <p className="mb-1.5 flex justify-between text-[12px] leading-5 text-sz-n-600">
                <b className="font-semibold text-sz-n-900">
                  {nameOf(proposal)}
                </b>
                <span className="tabular-nums">
                  {mdhm(proposal.proposedAt)}
                </span>
              </p>
              <QuoteBox>{proposal.reason}</QuoteBox>
            </div>
          ))}
      </div>
    </section>
  );
}
