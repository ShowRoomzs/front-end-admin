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
  isBrandInvoice,
  isInvoiceOpen,
} from "@/features/settlement/utils/view";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface Cell {
  key: string;
  header: string;
  width?: number;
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
          <col key={cell.key} style={{ width: cell.width }} />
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

export function PayoutSection(props: {
  detail: SettlementDetail;
  isRevealed: boolean;
  /** 없으면 이 운영자는 열 수 없다 */
  onToggleAccount?: () => void;
}) {
  const { detail, isRevealed, onToggleAccount } = props;
  const { payouts } = detail;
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
        <Quiet>금액이 확정되면 받는 계좌와 지급일이 정해집니다</Quiet>
      ) : (
        <MiniTable
          cells={[
            { key: "payee", header: "받는 곳" },
            { key: "amount", header: "금액", width: 122, isRight: true },
            { key: "account", header: "계좌", width: 172 },
            { key: "state", header: "지급일", width: 158 },
          ]}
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
                accountText(row, isRevealed) ??
                (row.payee === "PLATFORM" ? "쇼룸즈 계좌" : "등록한 계좌 없음"),
              state: (
                <>
                  {payoutState(row, detail)}
                  {row.attempt > 0 && small(`다시 보냄 ${row.attempt}번`)}
                </>
              ),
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

function Quiet(props: { children: ReactNode }) {
  return (
    <p className="text-[12px] leading-5 text-sz-n-600">{props.children}</p>
  );
}

// ── 증빙 ─────────────────────────────────────────────

/** 발행하는 쪽 → 받는 쪽 */
function documentParties(doc: TaxDocument, detail: SettlementDetail) {
  const { brandName, showroomName } = detail.overview;
  if (isBrandInvoice(doc.type)) return ["쇼룸즈", brandName];
  return doc.type === "WITHHOLDING_RECEIPT"
    ? [brandName, showroomName]
    : [showroomName, brandName];
}

export function EvidenceSection(props: {
  detail: SettlementDetail;
  onView: (document: TaxDocument) => void;
}) {
  const { detail, onView } = props;
  const docs = detail.taxDocuments;
  return (
    <DetailSection title="증빙">
      {docs.length === 0 ? (
        <Quiet>금액이 확정되면 필요한 서류가 나옵니다</Quiet>
      ) : (
        <MiniTable
          cells={[
            { key: "name", header: "서류" },
            { key: "from", header: "발행하는 쪽", width: 96 },
            { key: "to", header: "받는 쪽", width: 96 },
            { key: "amount", header: "금액", width: 112, isRight: true },
            { key: "state", header: "지금", width: 132 },
            { key: "view", header: "", width: 32 },
          ]}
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
                    {documentStateText(doc)}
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
      note={actions.canDownloadStatement ? undefined : "엑셀은 금액이 확정되면"}
      action={
        <button
          type="button"
          className={PANEL_BTN_SM}
          disabled={!actions.canDownloadStatement || isDownloading}
          onClick={onDownload}
        >
          정산 명세 엑셀
        </button>
      }
    >
      <MiniTable
        cells={[
          { key: "number", header: "최근 주문", width: 114 },
          { key: "consumer", header: "소비자", width: 64 },
          { key: "product", header: "상품" },
          { key: "state", header: "상태", width: 80 },
          { key: "paid", header: "결제 금액", width: 104, isRight: true },
          { key: "reward", header: "리워드", width: 70, isRight: true },
        ]}
        rows={items.rows.map((row) => ({
          key: row.itemId,
          values: {
            number: row.orderNumber,
            consumer: row.consumerNameMasked,
            product: (
              <span
                title={[row.productName, row.optionName]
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
        </KvRow>
        <KvRow label="인플루언서">
          <PanelLink to={`${INFLUENCER_DETAIL_PATH}/${overview.creatorId}`}>
            {overview.showroomName}
          </PanelLink>
          {small(props.creatorTaxText)}
        </KvRow>
        <KvRow label="계약">
          <PanelLink to={`/contract/${overview.contractId}`}>
            계약 보기
          </PanelLink>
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
