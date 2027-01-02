import { CopyButton } from "@/common/components/Panel/CopyButton";
import { DueText } from "@/common/components/Panel/DueText";
import {
  KvList,
  KvRow,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import { PANEL_BTN, TEXT_OVER } from "@/common/components/Panel/panelStyle";
import { NowTitle, PanelLink } from "@/common/components/Panel/StatusBlocks";
import {
  policyDaysText,
  usePolicyValues,
} from "@/common/hooks/usePolicyValues";
import { useGetBrandMemberDetail } from "@/features/brandMember/hooks/useBrandMember";
import { ORDER_LIST_PATH } from "@/features/order/constants/params";
import {
  BRAND_SUSPENDED,
  CREATOR_SUSPENDED,
  HOMETAX_URL,
  TAX_INVOICE_UNVERIFIED,
} from "@/features/settlement/constants/params";
import { AmountRow } from "@/features/settlement/components/detail/Amounts";
import type {
  ClawbackListItem,
  SettlementDetail,
  TaxDocument,
} from "@/features/settlement/types";
import {
  clawbackText,
  isRetryOver,
  PAYOUT_TIME,
} from "@/features/settlement/utils/board";
import {
  kst,
  maskAccount,
  md,
  mdhm,
  rate,
  minus,
  won,
  ymd,
} from "@/features/settlement/utils/format";
import {
  usePayoutDate,
  useTodoDueAt,
} from "@/features/settlement/hooks/usePayoutDate";
import {
  useRecalculatedRefund,
  useSettlementParties,
} from "@/features/settlement/hooks/useSettlementParties";
import { todayInKst, toKstDate } from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";
import type { DetailTask } from "@/features/settlement/utils/tasks";
import {
  cashReceiptOf,
  creatorInvoiceOf,
  documentStateText,
  isInvoiceOpen,
} from "@/features/settlement/utils/view";
import { THREAD_PAGE_PATH } from "@/features/thread/constants/params";
import type { ReactNode } from "react";

const small = (text: string) => (
  <small className="ml-2 text-[12px] text-sz-n-600">{text}</small>
);

/** 환불한 주문 — 주문 관리에서 그 번호로 찾는다 */
function OrderLink(props: { orderNumber: string | null }) {
  const { orderNumber } = props;
  if (!orderNumber) return <>—</>;
  return (
    <PanelLink
      to={`${ORDER_LIST_PATH}?keyword=${encodeURIComponent(orderNumber)}`}
    >
      {orderNumber}
    </PanelLink>
  );
}

/** 테두리 상자 안의 이름 · 값(시안 「보낼 계좌」 · 「발행할 내용」) */
function ValueBox(props: {
  rows: Array<{ label: string; value: ReactNode; copy?: string | null }>;
}) {
  return (
    <dl className="mt-1 rounded-[8px] border border-sz-n-200 px-3.5">
      {props.rows.map((row) => (
        <div
          key={row.label}
          className="grid min-h-[39px] grid-cols-[72px_minmax(0,1fr)] items-center gap-x-1 border-t border-sz-n-100 py-2 first:border-t-0"
        >
          <dt className="text-[12px] text-sz-n-600">{row.label}</dt>
          <dd className="text-[14px] leading-[22px] tabular-nums text-sz-n-900 [overflow-wrap:anywhere]">
            {row.value}
            {row.copy && <CopyButton text={row.copy} />}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** 오른쪽 맨 위 「지금」 — 고른 할 일, 없으면 정산이 지금 무엇을 기다리는지 */
export function NowPanel(props: {
  detail: SettlementDetail;
  task: DetailTask | null;
  refunds: Array<ClawbackListItem>;
  isRevealed: boolean;
}) {
  const { detail, task, refunds, isRevealed } = props;
  if (!task) return <NowWaiting detail={detail} />;
  if (task.kind === "RESEND")
    return (
      <NowResend detail={detail} taskKey={task.key} isRevealed={isRevealed} />
    );
  if (task.kind === "VERIFY")
    return <NowVerify detail={detail} document={task.document} />;
  if (task.kind === "RECEIPT")
    return (
      <PanelSection title="지금">
        <NowTitle>현금영수증 미제출</NowTitle>
        <KvList labelWidth={116}>
          <KvRow label="제출 기한">
            <DueText dueAt={task.document.dueDate} isFull />
          </KvRow>
          <KvRow label="발급할 금액">{won(task.document.totalAmount)}</KvRow>
        </KvList>
      </PanelSection>
    );
  if (task.kind === "CLAIM")
    return (
      <NowClaim detail={detail} taskKey={task.key} clawback={task.clawback} />
    );
  if (task.kind === "DEPOSIT")
    return (
      <PanelSection title="지금">
        <NowTitle>입금 기다리는 중</NowTitle>
        <KvList labelWidth={116}>
          <KvRow label="청구한 금액">{won(task.clawback.brandAmount)}</KvRow>
          {task.clawback.claimedOn && (
            <KvRow label="청구한 날">{md(task.clawback.claimedOn)}</KvRow>
          )}
          {task.clawback.claimMethod && (
            <KvRow label="청구한 방법">{task.clawback.claimMethod}</KvRow>
          )}
        </KvList>
      </PanelSection>
    );
  return (
    <NowInvoice detail={detail} document={task.document} refunds={refunds} />
  );
}

/** 은행이 돌려보낸 지급 — 바뀐 계좌가 있으면 그 계좌로 보낸다 */
function NowResend(props: {
  detail: SettlementDetail;
  taskKey: string;
  isRevealed: boolean;
}) {
  const { detail, taskKey, isRevealed } = props;
  const dueAt = useTodoDueAt(detail, taskKey);
  const failed = detail.rail.failedPayout!;
  const payout = detail.payouts?.rows.find(
    (row) => row.payoutId === failed.payoutId
  );
  const current = payout?.currentProfileAccount;
  const account = current?.accountNumber ? current : payout;
  const isOver = isRetryOver(detail);
  const isChanged =
    !!current?.accountNumber && current.accountNumber !== payout?.accountNumber;
  const number = account?.accountNumber;
  const { creatorAccountChangedAt } = useSettlementParties(detail);
  // 브랜드는 바꾼 때를 주지 않는다
  const changedAt =
    payout?.payee === "CREATOR" ? creatorAccountChangedAt : null;
  return (
    <>
      <PanelSection title="지금">
        <NowTitle>
          {isOver ? `${failed.retryLimit}번 모두 지급 실패` : "지급 실패"}
        </NowTitle>
        <KvList labelWidth={116}>
          <KvRow label="은행이 알려 준 사유">
            {failed.failReason ?? failed.failCode ?? "—"}
          </KvRow>
          <KvRow label={isOver ? "마지막으로 실패한 때" : "실패한 때"}>
            {mdhm(failed.failedAt)}
          </KvRow>
          <KvRow label="다시 보낸 횟수">
            {failed.attempt}번
            {small(isOver ? "더 보낼 수 없음" : `${failed.retryLimit}번까지`)}
          </KvRow>
          {dueAt && (
            <KvRow label={isOver ? "처리 기한" : "보낼 기한"}>
              <DueText dueAt={dueAt} unit="business" isFull />
            </KvRow>
          )}
        </KvList>
      </PanelSection>
      <PanelSection title={isOver ? "결제대행사에 요청할 내용" : "보낼 계좌"}>
        <ValueBox
          rows={[
            { label: "은행", value: account?.bankName ?? "—" },
            {
              label: "계좌번호",
              value: number
                ? isRevealed
                  ? number
                  : maskAccount(number)
                : "등록한 계좌 없음",
              copy: isRevealed ? number : null,
            },
            {
              label: "예금주",
              value: (
                <>
                  {account?.accountHolder ?? "—"}
                  {isChanged &&
                    small(
                      changedAt
                        ? `${md(changedAt)}에 바꾼 계좌`
                        : "실패한 뒤 바꾼 계좌"
                    )}
                </>
              ),
            },
            {
              label: "금액",
              value: won(failed.amount),
              copy: isOver ? String(failed.amount) : null,
            },
          ]}
        />
      </PanelSection>
    </>
  );
}

function NowVerify(props: { detail: SettlementDetail; document: TaxDocument }) {
  const { detail, document } = props;
  const { data: policy } = usePolicyValues();
  const payoutDate = usePayoutDate()(todayInKst());
  return (
    <PanelSection title="지금">
      <NowTitle>세금계산서 확인</NowTitle>
      <KvList labelWidth={116}>
        <KvRow label="제출한 때">{mdhm(document.submittedAt)}</KvRow>
        {document.dueDate && (
          <KvRow label="확인 기한">
            <DueText dueAt={document.dueDate} unit="business" isFull />
          </KvRow>
        )}
        <KvRow label="승인하면">
          {payoutDate ??
            `${policyDaysText(policy, "settlementPayoutBusinessDays")} 뒤`}
          에 {won(detail.rail.creatorPayoutAmount)} 지급
        </KvRow>
      </KvList>
      <a
        href={HOMETAX_URL}
        target="_blank"
        rel="noreferrer"
        className={`${PANEL_BTN} mt-2`}
      >
        홈택스 열기 ↗
      </a>
    </PanelSection>
  );
}

function NowClaim(props: {
  detail: SettlementDetail;
  taskKey: string;
  clawback: ClawbackListItem;
}) {
  const { detail, taskKey, clawback } = props;
  const dueAt = useTodoDueAt(detail, taskKey);
  const fee = clawback.refundAmount - clawback.brandAmount;
  return (
    <PanelSection title="지금">
      <NowTitle>브랜드에게 돌려받을 돈</NowTitle>
      <KvList labelWidth={116}>
        <KvRow label="환불한 주문">
          <OrderLink orderNumber={clawback.orderNumber} />
          {small(md(clawback.createdAt))}
        </KvRow>
        <KvRow label="환불 사유">{clawback.reasonLabel}</KvRow>
        {dueAt && (
          <KvRow label="청구 기한">
            <DueText dueAt={dueAt} unit="business" isFull />
          </KvRow>
        )}
      </KvList>
      <div className="mt-2.5">
        <AmountRow label="환불 금액" value={won(clawback.refundAmount)} />
        {fee > 0 && (
          <AmountRow
            label="돌려받는 결제 수수료"
            note={rate(detail.breakdown.brand.pgFee.rate)}
            value={minus(fee)}
          />
        )}
        <AmountRow
          isTotal
          label="청구할 금액"
          value={won(clawback.brandAmount)}
        />
      </div>
    </PanelSection>
  );
}

/** 수수료 · 수정세금계산서 발행 전 — 홈택스에 넣을 값을 복사한다 */
function NowInvoice(props: {
  detail: SettlementDetail;
  document: TaxDocument;
  refunds: Array<ClawbackListItem>;
}) {
  const { detail, document, refunds } = props;
  const isCredit = document.type === "BRAND_TAX_INVOICE_CREDIT";
  // 서버의 공급받는자는 이 문서에서 운영사 정보라 브랜드 회원 정보를 쓴다
  const { data: brand } = useGetBrandMemberDetail(detail.overview.marketId);
  const number = brand?.businessInfo.businessRegistrationNumber;
  const email = brand?.settlementInfo.taxEmail;
  const basis = document.creditBasis;
  const refund = refunds.find(
    ({ clawbackNumber }) => clawbackNumber === basis?.clawbackNumber
  );
  const amount = (value: number) => (isCredit ? minus(value) : won(value));
  const copyAmount = (value: number) =>
    `${isCredit ? "-" : ""}${Math.abs(value)}`;
  return (
    <>
      <PanelSection title="지금">
        <NowTitle>
          {isCredit ? "수정세금계산서 발행 전" : "수수료 세금계산서 발행 전"}
        </NowTitle>
        <KvList labelWidth={116}>
          {refund && (
            <KvRow label="환불한 주문">
              <OrderLink orderNumber={refund.orderNumber} />
              {small(md(refund.createdAt))}
            </KvRow>
          )}
          {isCredit && (
            <KvRow label="돌려준 수수료">
              {won(Math.abs(document.totalAmount))}
            </KvRow>
          )}
          <KvRow label="발행 기한">
            {document.dueDate ? (
              <DueText dueAt={document.dueDate} isFull />
            ) : (
              "—"
            )}
          </KvRow>
        </KvList>
      </PanelSection>
      <PanelSection title="발행할 내용">
        <ValueBox
          rows={[
            ...(isCredit
              ? [
                  ...(basis?.originalApprovalNumber
                    ? [
                        {
                          label: "처음 승인번호",
                          value: basis.originalApprovalNumber,
                          copy: basis.originalApprovalNumber,
                        },
                      ]
                    : []),
                  { label: "사유", value: "공급가액 변동" },
                  ...(basis
                    ? [
                        {
                          label: "작성일자",
                          value: (
                            <>
                              {ymd(basis.refundedOn)}
                              {small("환불한 날")}
                            </>
                          ),
                        },
                      ]
                    : []),
                ]
              : [
                  {
                    label: "공급받는자",
                    value: number ?? "—",
                    copy: number,
                  },
                  {
                    label: "이메일",
                    value: email ?? "등록한 값 없음",
                    copy: email,
                  },
                  { label: "품목", value: "결제 수수료", copy: "결제 수수료" },
                ]),
            {
              label: "공급가액",
              value: amount(document.supplyAmount),
              copy: copyAmount(document.supplyAmount),
            },
            {
              label: "세액",
              value: amount(document.vatAmount),
              copy: copyAmount(document.vatAmount),
            },
            ...(basis?.originalIssuedDate
              ? [
                  {
                    label: "비고",
                    value: ymd(basis.originalIssuedDate),
                    copy: ymd(basis.originalIssuedDate),
                  },
                ]
              : []),
          ]}
        />
      </PanelSection>
    </>
  );
}

/** 마감 다음 날 0시에 확정한다 */
function nextDay(dueAt: string) {
  return toKstDate(parseServerDateTime(dueAt)).add(1, "day");
}

/** 지급한 뒤의 현금영수증 — 누가 언제까지 무엇을 하는지 */
function receiptText(receipt: TaxDocument) {
  const confirmDueAt = receipt.autoConfirmAt ?? receipt.dueDate;
  if (receipt.status === "SUBMITTED" && confirmDueAt)
    return `브랜드가 ${md(confirmDueAt)}까지 확인`;
  if (receipt.status === "VERIFIED" && receipt.verifiedAt) {
    const word =
      receipt.confirmedBy === "AUTO"
        ? "자동 확인"
        : receipt.confirmedBy || receipt.verifiedByName
          ? "브랜드가 확인"
          : "확인";
    return `${md(receipt.verifiedAt)}에 ${word}`;
  }
  if (receipt.submitOverdue && receipt.receiptRequestedAt)
    return `${md(receipt.receiptRequestedAt)}에 요청함`;
  return documentStateText(receipt);
}

/** 할 일이 없을 때 — 정산 확인 중 · 조정 협의 · 지급 예정 · 지급 완료 */
function NowWaiting(props: { detail: SettlementDetail }) {
  const { detail } = props;
  const { rail, adjustment, overview, status, history } = detail;
  const { data: policy } = usePolicyValues();
  const payoutDays = policyDaysText(policy, "settlementPayoutBusinessDays");
  const payoutDateFrom = usePayoutDate();
  const refund = useRecalculatedRefund(detail);

  if (status === "REVIEWING") {
    const recalculated = history.find(
      (row) => row.eventType === "RECALCULATED"
    );
    const confirmOn = nextDay(rail.reviewDueAt);
    const payoutDate = payoutDateFrom(confirmOn);
    return (
      <PanelSection title="지금">
        <NowTitle>금액 확인 중</NowTitle>
        <KvList labelWidth={116}>
          <KvRow label="확인 마감">{mdhm(rail.reviewDueAt)}까지</KvRow>
          <KvRow label="금액 확정">{confirmOn.format("MM.DD")}</KvRow>
          <KvRow label="지급">
            {payoutDate
              ? `${payoutDate} ${PAYOUT_TIME}`
              : `확정하고 ${payoutDays} 뒤`}
          </KvRow>
          {recalculated && (
            <KvRow label="다시 확인하는 사유">
              {refund ? (
                <>
                  {md(recalculated.occurredAt)}에 {won(refund.amount)} 환불{" "}
                  <OrderLink orderNumber={refund.orderNumber} />
                </>
              ) : (
                <>
                  {md(recalculated.occurredAt)}에 환불
                  {/* 서버 문장은 「환불번호 · 브랜드 … · 리워드 …」 순서다 */}
                  {recalculated.detail &&
                    small(recalculated.detail.split(" · ")[0])}
                </>
              )}
            </KvRow>
          )}
        </KvList>
      </PanelSection>
    );
  }

  if (status === "ADJUSTING" && adjustment) {
    const latest = [...adjustment.proposals].sort((a, b) => b.seq - a.seq)[0];
    const responder =
      latest?.status === "PENDING"
        ? latest.proposerType === "SELLER"
          ? overview.showroomName
          : overview.brandName
        : null;
    const confirmOn = nextDay(adjustment.deadlineAt);
    const payoutDate = payoutDateFrom(confirmOn);
    const isToday = kst(adjustment.deadlineAt).isSame(
      kst(new Date().toISOString()),
      "day"
    );
    return (
      <PanelSection title="지금">
        <NowTitle>리워드 조정 협의 중</NowTitle>
        <KvList labelWidth={116}>
          {responder && <KvRow label="답할 쪽">{responder}</KvRow>}
          <KvRow label="합의 기한">
            <span
              className={
                isToday ? "font-semibold text-sz-warning-text" : undefined
              }
            >
              {isToday
                ? `오늘 ${kst(adjustment.deadlineAt).format("HH:mm")}까지`
                : `${mdhm(adjustment.deadlineAt)}까지`}
            </span>
          </KvRow>
          <KvRow label="합의가 없으면">
            {confirmOn.format("MM.DD")} 원래 금액으로 확정,{" "}
            {payoutDate ?? `${payoutDays} 뒤`} 지급
          </KvRow>
          {adjustment.threadId && (
            <KvRow label="대화">
              <PanelLink
                to={`${THREAD_PAGE_PATH}?threadId=${adjustment.threadId}`}
              >
                이슈
              </PanelLink>
            </KvRow>
          )}
        </KvList>
      </PanelSection>
    );
  }

  const rowOf = (payee: "BRAND" | "CREATOR") =>
    detail.payouts?.rows.find((row) => row.payee === payee);
  const brandPaidAt = rowOf("BRAND")?.paidAt ?? null;
  const creatorPaidAt = rowOf("CREATOR")?.paidAt ?? null;

  if (status === "PAID") {
    const receipt = cashReceiptOf(detail);
    const isSplit =
      brandPaidAt && creatorPaidAt && md(brandPaidAt) !== md(creatorPaidAt);
    return (
      <PanelSection title="지금">
        <NowTitle>지급 완료</NowTitle>
        <KvList labelWidth={116}>
          {isSplit ? (
            <>
              <KvRow label="브랜드 지급">{md(brandPaidAt)} 완료</KvRow>
              <KvRow label="인플루언서 지급">{md(creatorPaidAt)} 완료</KvRow>
            </>
          ) : (
            <>
              <KvRow label="지급한 날">{md(rail.paidAt)}</KvRow>
              <KvRow label="확정한 날">{md(rail.confirmedAt)}</KvRow>
            </>
          )}
          {receipt && <KvRow label="현금영수증">{receiptText(receipt)}</KvRow>}
        </KvList>
      </PanelSection>
    );
  }

  const reasons = rail.blockReasons;
  const isSuspended = reasons.some(
    ({ code }) => code === BRAND_SUSPENDED || code === CREATOR_SUSPENDED
  );
  const others = reasons.filter(
    ({ code }) =>
      code !== TAX_INVOICE_UNVERIFIED &&
      code !== BRAND_SUSPENDED &&
      code !== CREATOR_SUSPENDED
  );
  const invoice = creatorInvoiceOf(detail);
  const isWaitingInvoice = isInvoiceOpen(invoice?.status);
  const isRejected = invoice?.status === "REJECTED";
  const isStopped = isSuspended || others.length > 0;
  const rejectedAt = history.find(
    (row) => row.eventType === "TAX_INVOICE_REJECTED"
  )?.occurredAt;
  // 브랜드에게 보냈으면 남은 인플루언서 지급일, 아니면 브랜드 지급일
  const payoutDueDate = brandPaidAt
    ? isWaitingInvoice
      ? null
      : (rowOf("CREATOR")?.dueDate ?? rail.payoutDueDate)
    : (rail.payoutDueDate ?? rowOf("BRAND")?.dueDate);
  return (
    <PanelSection title="지금">
      <NowTitle>
        {isStopped
          ? "지급 멈춤"
          : isRejected
            ? "세금계산서를 다시 기다리는 중"
            : isWaitingInvoice
              ? "세금계산서를 기다리는 중"
              : brandPaidAt
                ? "인플루언서 지급 예정"
                : "지급 예정"}
      </NowTitle>
      <KvList labelWidth={116}>
        {isSuspended && (
          <>
            <KvRow label="멈춘 이유">
              <span className={TEXT_OVER}>
                {rail.suspensionPayee === "CREATOR" ? "인플루언서" : "브랜드"}{" "}
                계정 정지
              </span>
              {rail.suspensionReasonLabel && ` · ${rail.suspensionReasonLabel}`}
            </KvRow>
            {(rail.suspendedByName || rail.suspendedAt) && (
              <KvRow label="정지한 때">
                {[
                  rail.suspendedAt && mdhm(rail.suspendedAt),
                  rail.suspendedByName,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </KvRow>
            )}
            <KvRow label="정지가 풀리면">다음 영업일에 자동으로 지급</KvRow>
          </>
        )}
        {others.map((reason) => (
          <KvRow key={reason.code} label="멈춘 이유">
            {reason.label}
          </KvRow>
        ))}
        {isRejected && invoice && (
          <>
            {rejectedAt && <KvRow label="반려한 때">{mdhm(rejectedAt)}</KvRow>}
            <KvRow label="반려 사유">
              {invoice.rejectReasonLabel ?? invoice.rejectReason ?? "—"}
            </KvRow>
          </>
        )}
        {isWaitingInvoice && !isRejected && invoice?.dueDate && (
          <KvRow label="제출 기한">
            <DueText dueAt={invoice.dueDate} isFull />
          </KvRow>
        )}
        {!isStopped && payoutDueDate && (
          <KvRow label={isWaitingInvoice ? "브랜드 지급" : "지급"}>
            {md(payoutDueDate)} {PAYOUT_TIME}
          </KvRow>
        )}
        {brandPaidAt ? (
          <KvRow label="브랜드 지급">{md(brandPaidAt)} 완료</KvRow>
        ) : (
          <KvRow label="확정한 날">{md(rail.confirmedAt)}</KvRow>
        )}
      </KvList>
    </PanelSection>
  );
}

/** 「지급 뒤 환불」 — 이 정산에서 나간 환불과, 이 정산에서 뺀 앞선 환불 */
export function RefundSection(props: {
  detail: SettlementDetail;
  refunds: Array<ClawbackListItem>;
}) {
  const { detail, refunds } = props;
  const rows = [
    ...refunds.map((row) => ({
      number: row.clawbackNumber,
      order: row.orderNumber,
      amount: row.brandAmount,
      text:
        row.brandStatus === "APPLIED" && row.appliedSettlementNumber
          ? `${row.appliedSettlementNumber}에서 뺌`
          : clawbackText(row),
    })),
    ...detail.clawbacksApplied.map((row) => ({
      number: row.clawbackNumber,
      order: row.orderNumber,
      amount: row.brandAmount,
      text: "이 정산에서 뺌",
    })),
  ];
  if (rows.length === 0) return null;
  return (
    <PanelSection title="지급 뒤 환불">
      {rows.map((row) => (
        <div
          key={`${row.number}-${row.text}`}
          className="border-t border-sz-n-100 py-1 first-of-type:border-t-0"
        >
          <KvList labelWidth={116}>
            <KvRow label="차감번호">{row.number}</KvRow>
            <KvRow label="환불한 주문">
              <OrderLink orderNumber={row.order} />
            </KvRow>
            <KvRow label="돌려받을 금액">{won(row.amount)}</KvRow>
            <KvRow label="지금">{row.text}</KvRow>
          </KvList>
        </div>
      ))}
    </PanelSection>
  );
}
