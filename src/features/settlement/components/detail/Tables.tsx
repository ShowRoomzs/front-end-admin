import {
  DetailSection,
  PanelLink,
} from "@/common/components/Panel/StatusBlocks";
import { KvList, KvRow } from "@/common/components/Panel/PanelSide";
import {
  LINK_CLASS,
  PANEL_BTN_SM,
  TEXT_OVER,
} from "@/common/components/Panel/panelStyle";
import {
  BRAND_DETAIL_PATH,
  BRAND_SUSPENDED,
  CREATOR_SUSPENDED,
  INFLUENCER_DETAIL_PATH,
} from "@/features/settlement/constants/params";
import { GROUP_BUY_LIST_PATH } from "@/features/groupBuy/constants/params";
import { useSettlementParties } from "@/features/settlement/hooks/useSettlementParties";
import { usePayoutDate } from "@/features/settlement/hooks/usePayoutDate";
import { toKstDate } from "@/common/utils/dueText";
import { columnWidth } from "@/common/components/Panel/columnWidth";
import { parseServerDateTime } from "@/common/utils/formatDate";
import type {
  Payout,
  SettlementDetail,
  TaxDocument,
} from "@/features/settlement/types";
import {
  maskAccount,
  md,
  minus,
  won,
} from "@/features/settlement/utils/format";
import {
  creatorInvoiceOf,
  DOCUMENT_NAME,
  documentStateText,
  invoiceRegisteredAt,
  isBrandInvoice,
  isInvoiceOpen,
} from "@/features/settlement/utils/view";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface Cell {
  key: string;
  header: string;
  width?: number;
  /** 창 폭 1280에서의 폭 */
  narrowWidth?: number;
  isRight?: boolean;
}

/** 상세 안의 작은 표 — 머리 12px 회색 · 줄 41px */
function MiniTable(props: {
  cells: Array<Cell>;
  rows: Array<{ key: number; values: Record<string, ReactNode> }>;
}) {
  const { cells, rows } = props;
  const cellClass = (cell: Cell) =>
    cn(
      "overflow-hidden text-ellipsis whitespace-nowrap pr-3 last:pr-0",
      cell.isRight && "pr-7 text-right last:pr-0"
    );
  return (
    <table className="w-full table-fixed text-[12px] text-sz-n-900">
      <colgroup>
        {cells.map((cell) => (
          <col key={cell.key} style={{ width: columnWidth(cell) }} />
        ))}
      </colgroup>
      <thead>
        <tr>
          {cells.map((cell) => (
            <th
              key={cell.key}
              className={cn(
                "h-8 text-left font-normal text-sz-n-600",
                cellClass(cell)
              )}
            >
              {cell.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key}>
            {cells.map((cell) => (
              <td
                key={cell.key}
                className={cn(
                  "h-[41px] border-t border-sz-n-100 tabular-nums",
                  cellClass(cell)
                )}
              >
                {row.values[cell.key]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const small = (text: string) => (
  <span className="ml-2 text-sz-n-600">{text}</span>
);

// ── 지급 ─────────────────────────────────────────────

function accountText(
  account: {
    bankName: string | null;
    accountNumber: string | null;
  },
  isRevealed: boolean
): string | null {
  const { bankName, accountNumber } = account;
  if (!accountNumber) return null;
  return [bankName, isRevealed ? accountNumber : maskAccount(accountNumber)]
    .filter(Boolean)
    .join(" ");
}

/** 지급에 실패한 뒤 계좌를 바꿨으면 다음에 보낼 그 계좌다 */
function payoutAccount(row: Payout) {
  return row.status === "FAILED" && row.currentProfileAccount?.accountNumber
    ? row.currentProfileAccount
    : row;
}

function payoutState(row: Payout, detail: SettlementDetail): ReactNode {
  if (row.status === "PAID") return `${md(row.paidAt)} 지급`;
  if (row.status === "FAILED")
    return <span className={TEXT_OVER}>{md(row.failedAt)} 지급 실패</span>;
  if (row.status === "NOT_APPLICABLE") return "보낼 금액 없음";
  if (row.failCode === BRAND_SUSPENDED || row.failCode === CREATOR_SUSPENDED)
    return "지급 멈춤 · 계정 정지";
  const invoice = creatorInvoiceOf(detail);
  if (
    row.payee === "CREATOR" &&
    row.status === "BLOCKED" &&
    invoice &&
    isInvoiceOpen(invoice.status)
  ) {
    return invoice.status === "REJECTED"
      ? "세금계산서를 다시 받은 뒤"
      : "세금계산서 승인 뒤";
  }
  if (row.status === "HELD" || row.status === "BLOCKED")
    return row.failReason ? `지급 멈춤 · ${row.failReason}` : "지급 멈춤";
  if (row.status === "REQUESTED") return "보내는 중";
  return row.dueDate ? `${md(row.dueDate)} 예정` : "지급일 미정";
}

const PAYOUT_CELLS: Array<Cell> = [
  { key: "payee", header: "받는 곳", width: 190, narrowWidth: 137 },
  {
    key: "amount",
    header: "금액",
    width: 120,
    narrowWidth: 113,
    isRight: true,
  },
  { key: "account", header: "계좌" },
  { key: "state", header: "지급일", width: 170, narrowWidth: 132 },
];

export function PayoutSection(props: {
  detail: SettlementDetail;
  isRevealed: boolean;
  /** 없으면 이 운영자는 열 수 없다 */
  onToggleAccount?: () => void;
}) {
  const { detail, isRevealed, onToggleAccount } = props;
  const { payouts } = detail;
  const parties = useSettlementParties(detail);
  const payoutDate = usePayoutDate();
  const decideAt =
    detail.status === "ADJUSTING"
      ? detail.adjustment?.deadlineAt
      : detail.rail.reviewDueAt;
  // 확정 전 — 조정 · 환불이 없을 때의 예정일
  const expectedDate = decideAt
    ? payoutDate(toKstDate(parseServerDateTime(decideAt)).add(1, "day"))
    : null;
  const rows = (payouts?.rows ?? []).filter(
    (row) => row.payee !== "PLATFORM" || row.amount !== 0
  );
  const hasAccount = rows.some((row) => row.accountNumber);
  return (
    <DetailSection
      title="지급"
      action={
        hasAccount &&
        onToggleAccount && (
          <button
            type="button"
            className={LINK_CLASS}
            onClick={onToggleAccount}
          >
            {isRevealed ? "계좌번호 가리기" : "계좌번호 보기"}
          </button>
        )
      }
    >
      {rows.length === 0 ? (
        <MiniTable
          cells={PAYOUT_CELLS}
          rows={[
            {
              key: 0,
              name: detail.overview.brandName,
              kind: "브랜드",
              amount: detail.rail.brandPayoutAmount,
              account: parties.brandAccount,
            },
            {
              key: 1,
              name: detail.overview.showroomName,
              kind: "인플루언서",
              amount: detail.rail.creatorPayoutAmount,
              account: parties.creatorAccount,
            },
          ].map(({ key, name, kind, amount, account }) => ({
            key,
            values: {
              payee: (
                <>
                  {name}
                  {small(kind)}
                </>
              ),
              amount: won(amount),
              account: account ?? "확정할 때 등록된 계좌",
              state: expectedDate ? `${expectedDate} 예정` : "지급일 미정",
            },
          }))}
        />
      ) : (
        <MiniTable
          cells={PAYOUT_CELLS}
          rows={rows.map((row) => ({
            key: row.payoutId,
            values: {
              payee: (
                <>
                  {row.payeeName}
                  {small(PAYEE_TEXT[row.payee])}
                </>
              ),
              amount: won(row.amount),
              account:
                accountText(payoutAccount(row), isRevealed) ??
                (row.payee === "PLATFORM"
                  ? "쇼룸즈 계좌"
                  : row.payee === "BRAND" && parties.isBrandWithdrawn
                    ? "탈퇴해 따로 보관"
                    : "등록한 계좌 없음"),
              state: payoutState(row, detail),
            },
          }))}
        />
      )}
      {payouts && !payouts.check.balanced && (
        <p role="alert" className="mt-2 text-[12px] text-sz-danger-text">
          보낼 금액의 합이 들어온 돈과 맞지 않습니다. 개발팀에 확인해 주세요.
        </p>
      )}
    </DetailSection>
  );
}

const PAYEE_TEXT: Record<Payout["payee"], string> = {
  BRAND: "브랜드",
  CREATOR: "인플루언서",
  PLATFORM: "플랫폼 수수료 · 부가세",
};

// ── 증빙 ─────────────────────────────────────────────

/** 발행하는 쪽 → 받는 쪽 */
function documentParties(doc: TaxDocument, detail: SettlementDetail) {
  const { brandName, showroomName } = detail.overview;
  if (isBrandInvoice(doc.type)) return ["쇼룸즈", brandName];
  return doc.type === "WITHHOLDING_RECEIPT"
    ? [brandName, showroomName]
    : [showroomName, brandName];
}

const EVIDENCE_CELLS: Array<Cell> = [
  { key: "name", header: "서류", width: 132, narrowWidth: 99 },
  { key: "from", header: "발행하는 쪽" },
  { key: "to", header: "받는 쪽" },
  {
    key: "amount",
    header: "금액",
    width: 120,
    narrowWidth: 121,
    isRight: true,
  },
  { key: "state", header: "지금", width: 170, narrowWidth: 144 },
  { key: "view", header: "", width: 32, narrowWidth: 24, isRight: true },
];

/** 금액을 확정하기 전 — 확정한 뒤 만들 서류(서버는 확정할 때 만든다) */
function expectedDocuments({ overview, breakdown, rail }: SettlementDetail) {
  const { brandName, showroomName, creatorBusinessType } = overview;
  const { creator, brand } = breakdown;
  const isReceipt = creator.evidenceType === "CASH_RECEIPT";
  const creatorRow =
    creatorBusinessType === "BUSINESS"
      ? {
          name: isReceipt ? "현금영수증" : "세금계산서",
          from: showroomName,
          to: brandName,
          amount: won(rail.creatorPayoutAmount),
          state: isReceipt
            ? "지급한 날 발급 · 5일 안에 제출"
            : "금액이 확정되면 제출",
        }
      : {
          name: "원천징수영수증",
          from: brandName,
          to: showroomName,
          amount: won(creator.withholding?.amount ?? 0),
          state: "지급하면 자동 발급",
        };
  return [
    creatorRow,
    {
      name: "수수료 세금계산서",
      from: "쇼룸즈",
      to: brandName,
      amount: won(brand.pgFee.amount + brand.platformFee.amount),
      state: "금액이 확정되면 발행",
    },
  ];
}

export function EvidenceSection(props: {
  detail: SettlementDetail;
  onView: (document: TaxDocument) => void;
}) {
  const { detail, onView } = props;
  const docs = detail.taxDocuments;
  const rejectedAt = detail.history.find(
    (row) => row.eventType === "TAX_INVOICE_REJECTED"
  )?.occurredAt;
  return (
    <DetailSection title="증빙">
      {docs.length === 0 ? (
        <MiniTable
          cells={EVIDENCE_CELLS}
          rows={expectedDocuments(detail).map((values, key) => ({
            key,
            values,
          }))}
        />
      ) : (
        <MiniTable
          cells={EVIDENCE_CELLS}
          rows={docs.map((doc) => {
            const [from, to] = documentParties(doc, detail);
            return {
              key: doc.documentId,
              values: {
                name: DOCUMENT_NAME[doc.type],
                from,
                to,
                amount:
                  doc.type === "BRAND_TAX_INVOICE_CREDIT"
                    ? minus(doc.totalAmount)
                    : won(doc.totalAmount),
                state: (
                  <span className={cn(doc.submitOverdue && TEXT_OVER)}>
                    {documentStateText(
                      doc,
                      rejectedAt,
                      invoiceRegisteredAt(doc, detail.history)
                    )}
                  </span>
                ),
                // 원천징수영수증에는 주민등록번호가 있어 열지 않는다(결정 7-41)
                view: doc.fileName && doc.type !== "WITHHOLDING_RECEIPT" && (
                  <button
                    type="button"
                    className={LINK_CLASS}
                    aria-label={`${DOCUMENT_NAME[doc.type]} 보기`}
                    onClick={() => onView(doc)}
                  >
                    보기
                  </button>
                ),
              },
            };
          })}
        />
      )}
    </DetailSection>
  );
}

// ── 주문 ─────────────────────────────────────────────

export function OrderSection(props: {
  detail: SettlementDetail;
  isDownloading: boolean;
  onDownload: () => void;
}) {
  const { detail, isDownloading, onDownload } = props;
  const { items, actions } = detail;
  return (
    <DetailSection
      title={`주문 ${items.total.toLocaleString()}건`}
      action={
        <button
          type="button"
          className={PANEL_BTN_SM}
          disabled={!actions.canDownloadStatement || isDownloading}
          title={
            actions.canDownloadStatement
              ? undefined
              : "금액이 확정되면 받을 수 있습니다"
          }
          onClick={onDownload}
        >
          정산 명세 엑셀
        </button>
      }
    >
      <MiniTable
        cells={[
          { key: "number", header: "최근 주문", width: 122 },
          { key: "consumer", header: "소비자", width: 80, narrowWidth: 54 },
          { key: "product", header: "상품" },
          { key: "state", header: "상태", width: 110, narrowWidth: 66 },
          { key: "paid", header: "결제 금액", width: 113, isRight: true },
          {
            key: "reward",
            header: "리워드",
            width: 90,
            narrowWidth: 84,
            isRight: true,
          },
        ]}
        rows={items.rows.map((row) => ({
          key: row.itemId,
          values: {
            number: row.orderNumber,
            consumer: row.consumerNameMasked,
            product: (
              <span
                title={[row.productName, row.optionName, `${row.quantity}개`]
                  .filter(Boolean)
                  .join(" ")}
              >
                {[row.productName, row.optionName].filter(Boolean).join(" ")}
                {small(`${row.quantity}개`)}
              </span>
            ),
            state: row.statusLabel,
            paid: won(row.paidAmount),
            reward: won(row.rewardAmount),
          },
        }))}
      />
    </DetailSection>
  );
}

// ── 공구 정보 ────────────────────────────────────────

export function GroupBuySection(props: {
  detail: SettlementDetail;
  /** 「간이과세자」 · 「비사업자」 */
  creatorTaxText: string;
}) {
  const { overview, fixedFee } = props.detail;
  const { isBrandWithdrawn } = useSettlementParties(props.detail);
  return (
    <DetailSection title="공구 정보">
      <KvList labelWidth={128}>
        <KvRow label="공구">
          <PanelLink to={`${GROUP_BUY_LIST_PATH}/${overview.groupBuyId}`}>
            {overview.groupBuyTitle}
          </PanelLink>
          {small(`${md(overview.periodStartAt)} ~ ${md(overview.periodEndAt)}`)}
        </KvRow>
        <KvRow label="브랜드">
          <PanelLink to={`${BRAND_DETAIL_PATH}/${overview.marketId}`}>
            {overview.brandName}
          </PanelLink>
          {isBrandWithdrawn && small("탈퇴")}
        </KvRow>
        <KvRow label="인플루언서">
          <PanelLink to={`${INFLUENCER_DETAIL_PATH}/${overview.creatorId}`}>
            {overview.showroomName}
          </PanelLink>
          {small(props.creatorTaxText)}
        </KvRow>
        {(fixedFee?.amount ?? 0) > 0 && (
          <KvRow label="원고료(고정 지급)">
            {won(fixedFee!.amount!)}
            {small(
              [fixedFee!.triggerLabel, "브랜드가 직접 지급"]
                .filter(Boolean)
                .join(", ")
            )}
          </KvRow>
        )}
      </KvList>
    </DetailSection>
  );
}
