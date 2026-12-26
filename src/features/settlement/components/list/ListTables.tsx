import {
  StlBadge,
  FLINK_CLASS,
  TDim,
} from "@/features/settlement/components/shared/StlParts";
import {
  BUSINESS_TYPE_LABEL,
  CLAWBACK_STATUS,
  taxDocumentTone,
} from "@/features/settlement/constants/params";
import type {
  CashReceiptOverdueItem,
  ClawbackListItem,
  ClawbackRowStatus,
  EvidenceListItem,
  SettlementFooter,
  SettlementListItem,
} from "@/features/settlement/types";
import {
  md,
  mdDue,
  periodShort,
  won,
} from "@/features/settlement/utils/format";
import { cn } from "@/lib/utils";
import type { KeyboardEvent, ReactNode } from "react";

/*
  시안 07a `.tcard` 표 — 머리 11px/600 · `--n-50` · 9px 10px, 본문 12px · 11px 10px · 좌우 끝 20px,
  금액 우측 정렬 + 등폭, 합계 행 상단 1.5px `--n-300`. 행 클릭으로 상세(관리 열 · 체크박스 없음).
*/

const HEAD =
  "whitespace-nowrap border-b border-sz-n-200 bg-sz-n-50 px-2.5 py-[9px] text-left text-[11px] font-semibold text-sz-n-600 first:pl-5 last:pr-5";
const CELL =
  "h-[50px] whitespace-nowrap border-b border-sz-n-100 px-2.5 py-[11px] align-middle text-[12px] text-sz-n-900 first:pl-5 last:pr-5";
const FOOT =
  "border-t-[1.5px] border-sz-n-300 bg-sz-n-50 px-2.5 py-[11px] align-middle text-[12px] font-semibold text-sz-n-900 first:pl-5 last:pr-5";
const ROW =
  "group cursor-pointer outline-none hover:bg-sz-n-50 focus-visible:bg-sz-accent-50 [&:last-child>td]:border-b-0";

/** 행 클릭으로 상세에 간다 — 키보드(Tab · Enter · Space)로도 같은 동작을 한다 */
function rowNav(onOpen: () => void) {
  return {
    tabIndex: 0,
    onClick: onOpen,
    onKeyDown: (event: KeyboardEvent<HTMLTableRowElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onOpen();
      }
    },
  };
}

/** 시안 `.t-main` + `.t-sub2` — 공구명과 보조줄 */
function TitleCell(props: { title: string; sub: ReactNode }) {
  return (
    <>
      <span className="block truncate text-[12px] font-medium text-sz-n-900 group-hover:text-sz-accent-600">
        {props.title}
      </span>
      <span className="mt-[3px] block truncate text-[11px] text-sz-n-500">
        {props.sub}
      </span>
    </>
  );
}

/** 시안 `tfoot .fn` */
function Fn(props: { children: ReactNode }) {
  return (
    <span className="mt-[2px] block break-keep text-[11px] font-normal text-sz-n-500">
      {props.children}
    </span>
  );
}

function Table(props: {
  minWidth: number;
  cols: Array<number | null>;
  head: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table
        className="w-full table-fixed border-collapse"
        style={{ minWidth: props.minWidth }}
      >
        <colgroup>
          {props.cols.map((width, index) => (
            <col key={index} style={width ? { width } : undefined} />
          ))}
        </colgroup>
        <thead>
          <tr>{props.head}</tr>
        </thead>
        {props.children}
      </table>
    </div>
  );
}

/** 「일정」 열 — 서버 scheduleKind별 꼬리말 */
function scheduleText(item: SettlementListItem): ReactNode {
  if (!item.scheduleAt) return <TDim>—</TDim>;
  const date = md(item.scheduleAt);
  switch (item.scheduleKind) {
    case "REVIEW_DUE":
      return (
        <>
          {date} <TDim>확인 마감</TDim>
        </>
      );
    case "AGREEMENT_DUE":
      return (
        <>
          {date} <TDim>합의 기한</TDim>
        </>
      );
    case "PAYOUT_DUE":
      return (
        <>
          {date} <TDim>(예정)</TDim>
        </>
      );
    // 지급 완료 · 분배 실패는 날짜만(시안 07a 「지급 완료·실패=지급일」)
    default:
      return date;
  }
}

/** L1~L4 · L7 — 정산 회차 표 */
export function SettlementTable(props: {
  rows: Array<SettlementListItem>;
  footer: SettlementFooter | null;
  onRowClick: (row: SettlementListItem) => void;
}) {
  const { rows, footer, onRowClick } = props;
  return (
    <Table
      minWidth={980}
      cols={[116, null, 116, 108, 108, 120, 104, 120]}
      head={
        <>
          <th className={HEAD}>정산번호</th>
          <th className={HEAD}>공구 · 브랜드 × 인플루언서</th>
          <th className={cn(HEAD, "text-center")}>정산 대상 기간</th>
          <th className={cn(HEAD, "text-right")}>확정 거래액</th>
          <th className={cn(HEAD, "text-right")}>브랜드 수취액</th>
          <th className={cn(HEAD, "text-right")}>인플루언서 실지급</th>
          <th className={cn(HEAD, "text-center")}>상태</th>
          <th className={cn(HEAD, "text-center")}>일정</th>
        </>
      }
    >
      {rows.length > 0 && (
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.settlementId}
              className={ROW}
              {...rowNav(() => onRowClick(row))}
            >
              <td className={cn(CELL, "tabular-nums")}>
                {row.settlementNumber}
              </td>
              <td className={CELL}>
                <TitleCell
                  title={row.groupBuyTitle}
                  sub={
                    <>
                      {row.brandName} <TDim>×</TDim> {row.showroomName}
                      {row.creatorBusinessType === "BUSINESS" && " · 사업자"}
                    </>
                  }
                />
              </td>
              <td className={cn(CELL, "text-center tabular-nums")}>
                {periodShort(row.periodStartAt, row.periodEndAt)}
              </td>
              <td className={cn(CELL, "text-right tabular-nums")}>
                {won(row.confirmedSalesAmount)}
              </td>
              <td className={cn(CELL, "text-right tabular-nums")}>
                {won(row.brandPayoutAmount)}
              </td>
              <td className={cn(CELL, "text-right tabular-nums")}>
                {won(row.creatorPayoutAmount)}
              </td>
              <td className={cn(CELL, "text-center")}>
                <StlBadge tone={row.statusTone}>{row.statusLabel}</StlBadge>
              </td>
              <td className={cn(CELL, "text-center tabular-nums")}>
                {scheduleText(row)}
              </td>
            </tr>
          ))}
        </tbody>
      )}
      {rows.length > 0 && footer && footer.count > 0 && (
        <tfoot>
          <tr>
            <td className={FOOT} colSpan={3}>
              확정 금액 합계
              <Fn>
                지급 예정 · 지급 완료 · 분배 실패 {footer.count}건 —{" "}
                <b className="font-semibold">정산 확인 중 · 조정 협의는 제외</b>
                (금액이 바뀔 수 있다)
              </Fn>
            </td>
            <td className={cn(FOOT, "text-right tabular-nums")}>
              {won(footer.confirmedSalesAmount)}
            </td>
            <td className={cn(FOOT, "text-right tabular-nums")}>
              {won(footer.brandPayoutAmount)}
              <Fn>PG 수수료 {won(footer.pgFeeAmount)}</Fn>
            </td>
            <td className={cn(FOOT, "text-right tabular-nums")}>
              {won(footer.creatorPayoutAmount)}
              <Fn>
                원천징수 {won(footer.withholdingAmount)} · 사업자 부가세 +
                {won(footer.creatorVatAmount)}
              </Fn>
            </td>
            <td className={cn(FOOT, "text-center")} colSpan={2}>
              리워드 부가세{" "}
              <b className="font-semibold tabular-nums">
                {won(footer.rewardVatAmount)}
              </b>
              원<Fn>플랫폼 수수료 {won(footer.platformFeeAmount)}원</Fn>
            </td>
          </tr>
        </tfoot>
      )}
    </Table>
  );
}

/** 인플루언서 쪽 문서(세금계산서 · 원천징수영수증)면 사업자 구분을 붙인다 */
function isCreatorSide(row: EvidenceListItem): boolean {
  return (
    row.type === "CREATOR_TAX_INVOICE" ||
    row.type === "CREATOR_CASH_RECEIPT" ||
    row.type === "WITHHOLDING_RECEIPT"
  );
}

/**
 * 「처리 항목」 열의 앞말(시안 07a L5) — 운영자가 할 일로 부른다. 시안에 없는 유형은 서버 라벨 그대로.
 * 방향(「인플루언서 → 플랫폼」)은 서버 값이다.
 */
const EVIDENCE_TASK_LABEL: Partial<Record<EvidenceListItem["type"], string>> = {
  CREATOR_TAX_INVOICE: "세금계산서 확인",
  CREATOR_CASH_RECEIPT: "현금영수증 브랜드 확인",
  BRAND_TAX_INVOICE: "브랜드 세금계산서 발행",
};

/** 현금영수증은 브랜드가 확인한다(12-10) — 운영팀 처리 목록과 나눠 조회용으로만 아래에 둔다 */
function isCashReceipt(row: EvidenceListItem): boolean {
  return row.type === "CREATOR_CASH_RECEIPT";
}

function evidenceTask(row: EvidenceListItem): string {
  return EVIDENCE_TASK_LABEL[row.type] ?? row.typeLabel;
}

function evidenceDate(row: EvidenceListItem): string {
  if (row.inputAt) return `${md(row.inputAt)} 입력`;
  if (row.dueAt) return `${mdDue(row.dueAt)} 기한`;
  return "—";
}

/**
 * L5 — 증빙 표(한 행 = 문서 1건). 운영팀이 처리하는 세금계산서 확인 · 발행 건을 위에, 브랜드가 확인하는
 * 현금영수증 건을 아래 「브랜드 확인 — 조회만」 표로 나눈다(어드민에서 고칠 것 12-10 3절).
 */
export function EvidenceTable(props: {
  rows: Array<EvidenceListItem>;
  onRowClick: (row: EvidenceListItem) => void;
}) {
  const { rows, onRowClick } = props;
  const operatorRows = rows.filter((row) => !isCashReceipt(row));
  const cashReceiptRows = rows.filter(isCashReceipt);
  return (
    <>
      <EvidenceRowsTable rows={operatorRows} onRowClick={onRowClick} />
      {cashReceiptRows.length > 0 && (
        <>
          <div className="mb-2 mt-5 px-5 text-[12px] font-semibold text-sz-n-700">
            현금영수증 — 브랜드 확인{" "}
            <span className="font-normal text-sz-n-500">
              · 조회만 · 지급 뒤 제출 · 제출 후 2영업일이 지나면 자동 확인
            </span>
          </div>
          <EvidenceRowsTable rows={cashReceiptRows} onRowClick={onRowClick} />
        </>
      )}
    </>
  );
}

function EvidenceRowsTable(props: {
  rows: Array<EvidenceListItem>;
  onRowClick: (row: EvidenceListItem) => void;
}) {
  const { rows, onRowClick } = props;
  return (
    <Table
      minWidth={880}
      cols={[116, null, 240, 120, 104, 110]}
      head={
        <>
          <th className={HEAD}>정산번호</th>
          <th className={HEAD}>공구 · 대상</th>
          <th className={HEAD}>처리 항목</th>
          <th className={cn(HEAD, "text-center")}>입력 · 기한</th>
          <th className={cn(HEAD, "text-center")}>상태</th>
          <th className={cn(HEAD, "text-center")}>지급 영향</th>
        </>
      }
    >
      {rows.length > 0 && (
        <tbody>
          {rows.map((row) => (
            <tr
              key={`${row.settlementId}-${row.documentId}`}
              className={ROW}
              {...rowNav(() => onRowClick(row))}
            >
              <td className={cn(CELL, "tabular-nums")}>
                {row.settlementNumber}
              </td>
              <td className={CELL}>
                <TitleCell
                  title={row.groupBuyTitle}
                  sub={
                    <>
                      {row.counterpartyName}
                      {isCreatorSide(row) &&
                        ` · ${BUSINESS_TYPE_LABEL[row.creatorBusinessType]}`}
                    </>
                  }
                />
              </td>
              <td
                className={cn(CELL, "truncate")}
                title={`${evidenceTask(row)} · ${row.direction}`}
              >
                {evidenceTask(row)} <TDim>· {row.direction}</TDim>
              </td>
              <td className={cn(CELL, "text-center tabular-nums")}>
                {evidenceDate(row)}
              </td>
              <td className={cn(CELL, "text-center")}>
                <StlBadge tone={taxDocumentTone(row)}>
                  {row.statusLabel}
                </StlBadge>
              </td>
              <td className={cn(CELL, "text-center")}>
                {row.payoutImpact === "BLOCKING" ? (
                  <span className="text-sz-warning-text">지급 보류</span>
                ) : (
                  // 현금영수증도 무관 — 지급이 끝난 뒤에 받는 문서다(12.20 S-1)
                  <TDim>무관</TDim>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      )}
    </Table>
  );
}

/**
 * 현금영수증 미제출 표(12.22 S-4 ⑦) — 행 = 미제출 1건 · 오래 지난 순. 운영팀은 인플루언서에게 연락만 하므로
 * 행은 정산 상세로, 쇼룸명 옆 링크는 연락처가 있는 인플루언서 상세로 간다.
 */
export function CashReceiptOverdueTable(props: {
  rows: Array<CashReceiptOverdueItem>;
  onRowClick: (row: CashReceiptOverdueItem) => void;
  onOpenCreator: (row: CashReceiptOverdueItem) => void;
}) {
  const { rows, onRowClick, onOpenCreator } = props;
  return (
    <Table
      minWidth={940}
      cols={[116, null, 200, 116, 90, 100, 100]}
      head={
        <>
          <th className={HEAD}>정산번호</th>
          <th className={HEAD}>공구 · 브랜드</th>
          <th className={HEAD}>인플루언서</th>
          <th className={cn(HEAD, "text-right")}>현금영수증 금액</th>
          <th className={cn(HEAD, "text-center")}>지급일</th>
          <th className={cn(HEAD, "text-center")}>제출 기한</th>
          <th className={cn(HEAD, "text-center")}>지난 일수</th>
        </>
      }
    >
      {rows.length > 0 && (
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.documentId}
              className={ROW}
              {...rowNav(() => onRowClick(row))}
            >
              <td className={cn(CELL, "tabular-nums")}>
                {row.settlementNumber}
              </td>
              <td className={CELL}>
                <TitleCell title={row.groupBuyTitle} sub={row.brandName} />
              </td>
              <td className={CELL}>
                <span className="block truncate">{row.showroomName}</span>
                <button
                  type="button"
                  className={cn(FLINK_CLASS, "mt-[3px] block text-[11px]")}
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpenCreator(row);
                  }}
                  // 행의 Enter · Space 이동과 겹치지 않게 한다
                  onKeyDown={(event) => event.stopPropagation()}
                >
                  연락처 보기 ↗
                </button>
              </td>
              <td className={cn(CELL, "text-right tabular-nums")}>
                {won(row.amount)}
              </td>
              <td className={cn(CELL, "text-center tabular-nums")}>
                {mdDue(row.paidDate)}
              </td>
              <td className={cn(CELL, "text-center tabular-nums")}>
                {mdDue(row.submitDueDate)}
              </td>
              <td className={cn(CELL, "text-center")}>
                <StlBadge tone="WARNING" hideDot>
                  {row.overdueDays}일 지남
                </StlBadge>
              </td>
            </tr>
          ))}
        </tbody>
      )}
    </Table>
  );
}

/**
 * 인플루언서 측 차감 예정 행 — 12-04 G(251a4e5f)로 리워드 차감이 폐지되기 전에 생긴 행이다.
 * 서버는 다음 정산에 반영하지 않고 처리 방법이 정해질 때까지 그대로 둔다(G-4).
 */
function isLegacyCreatorPending(row: ClawbackListItem): boolean {
  return row.creatorStatus === "PENDING";
}

/**
 * 측별 상태를 한 줄 상태로 — 재계산 가상 행이면 재계산, 미회수가 하나라도 있으면 미회수,
 * 전부 반영이면 반영, 아니면 예정. 반영되지 않는 옛 인플루언서 예정 행은 한 줄 상태에 넣지 않는다.
 */
function clawbackRowStatus(row: ClawbackListItem): ClawbackRowStatus {
  const creatorStatus = isLegacyCreatorPending(row) ? null : row.creatorStatus;
  const sides = [row.brandStatus, creatorStatus].filter(
    (status): status is ClawbackRowStatus => status !== null
  );
  if (sides.includes("RECALCULATED")) return "RECALCULATED";
  if (sides.includes("UNRECOVERABLE")) return "UNRECOVERABLE";
  if (sides.length > 0 && sides.every((status) => status === "APPLIED")) {
    return "APPLIED";
  }
  return "PENDING";
}

/**
 * 측이 없으면 「—」 · 재계산 행은 금액 대신 「재계산」(차감이 아니다) ·
 * 측 상태가 한 줄 상태와 다르면(이미 빠진 몫 등) 그 상태를 흐리게 붙인다
 */
function shareCell(
  amount: number,
  side: ClawbackRowStatus | null,
  rowStatus: ClawbackRowStatus,
  appliedSettlementNumber: string | null
): ReactNode {
  if (rowStatus === "RECALCULATED") {
    return <TDim>{CLAWBACK_STATUS.RECALCULATED.label}</TDim>;
  }
  if (side === null) return <TDim>—</TDim>;
  return (
    <>
      {`− ${won(amount)}`}
      {side !== rowStatus && (
        <TDim className="block text-[11px]">
          {/* 한쪽만 차감된 건(시안 L6 CLW-0003 「STL-2608-015 차감」) — 차감 정산번호가 있으면 그 번호로 */}
          {side === "APPLIED" && appliedSettlementNumber
            ? `${appliedSettlementNumber} 차감`
            : CLAWBACK_STATUS[side].label}
        </TDim>
      )}
    </>
  );
}

function appliedCell(row: ClawbackListItem, status: ClawbackRowStatus) {
  // 재계산은 원 정산 그 자체가 다시 계산된다(시안 「차감 정산」 칸 = 원 정산번호)
  if (status === "RECALCULATED") return row.originSettlementNumber ?? "—";
  if (status === "APPLIED") return row.appliedSettlementNumber ?? "—";
  if (status === "UNRECOVERABLE") {
    return <TDim>{row.unrecoverableReasonLabel ?? "—"}</TDim>;
  }
  return <TDim>다음 정산 대기</TDim>;
}

/** L6 — 차감(클로백) 표 */
export function ClawbackTable(props: {
  rows: Array<ClawbackListItem>;
  onRowClick: (row: ClawbackListItem) => void;
}) {
  const { rows, onRowClick } = props;
  return (
    <Table
      minWidth={900}
      cols={[96, 116, null, 112, 104, 116, 104]}
      head={
        <>
          <th className={HEAD}>차감번호</th>
          <th className={HEAD}>원 정산</th>
          <th className={HEAD}>대상 · 사유</th>
          <th className={cn(HEAD, "text-right")}>브랜드 수취액</th>
          <th className={cn(HEAD, "text-right")}>리워드</th>
          <th className={cn(HEAD, "text-center")}>차감 정산</th>
          <th className={cn(HEAD, "text-center")}>상태</th>
        </>
      }
    >
      {rows.length > 0 && (
        <tbody>
          {rows.map((row, index) => {
            const status = clawbackRowStatus(row);
            const badge = CLAWBACK_STATUS[status];
            const productTarget = [row.productName, row.orderNumber]
              .filter(Boolean)
              .join(" · ");
            // 재계산 가상 행은 상품 · 주문 대신 이력 문장(환불 번호 · 금액 변동)이 사유다
            const target = productTarget || row.reasonLabel;
            const parties = [row.brandName, row.showroomName]
              .filter(Boolean)
              .join(" × ");
            const sub = productTarget
              ? [parties, row.reasonLabel].filter(Boolean).join(" · ")
              : parties;
            return (
              <tr
                key={`${row.clawbackNumber}-${index}`}
                className={ROW}
                {...rowNav(() => onRowClick(row))}
              >
                <td className={cn(CELL, "tabular-nums")}>
                  {row.clawbackNumber}
                </td>
                <td className={cn(CELL, "tabular-nums")}>
                  {row.originSettlementNumber ?? "—"}
                </td>
                <td className={CELL}>
                  <TitleCell title={target} sub={sub} />
                </td>
                <td className={cn(CELL, "text-right tabular-nums")}>
                  {shareCell(
                    row.brandAmount,
                    row.brandStatus,
                    status,
                    row.appliedSettlementNumber
                  )}
                </td>
                <td className={cn(CELL, "text-right tabular-nums")}>
                  {isLegacyCreatorPending(row) && status !== "RECALCULATED" ? (
                    <>
                      {`− ${won(row.creatorAmount)}`}
                      <TDim className="block text-[11px]">자동 차감 안 함</TDim>
                    </>
                  ) : (
                    shareCell(
                      row.creatorAmount,
                      row.creatorStatus,
                      status,
                      row.appliedSettlementNumber
                    )
                  )}
                </td>
                <td className={cn(CELL, "text-center tabular-nums")}>
                  {appliedCell(row, status)}
                </td>
                <td className={cn(CELL, "text-center")}>
                  {/* 서버 라벨(「미회수 · 베타: 플랫폼 손실 처리」)을 배지 + 보조줄로 나눠 그린다(시안 `.t-note`) */}
                  <StlBadge tone={badge.tone}>{badge.label}</StlBadge>
                  {badge.note && (
                    <span className="mt-[3px] block text-[11px] font-medium">
                      {badge.note}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      )}
    </Table>
  );
}
