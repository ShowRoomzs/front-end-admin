import { CopyButton } from "@/common/components/Panel/CopyButton";
import { DetailTitleBar } from "@/common/components/Panel/PageTitleBar";
import { KvRow } from "@/common/components/Panel/PanelSide";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import {
  FOCUS_RING,
  LINK_CLASS,
  PANEL_BTN,
} from "@/common/components/Panel/panelStyle";
import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import { useGetBrandMemberDetail } from "@/features/brandMember/hooks/useBrandMember";
import { threadPath } from "@/features/memberShared/constants/params";
import { trackingUrlOf } from "@/features/order/constants/labels";
import {
  brandPath,
  creatorPath,
  groupBuyPath,
} from "@/features/order/constants/params";
import type { DeliveryCarrier } from "@/features/order/types";
import { formatInvoice, formatWon } from "@/features/order/utils/format";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/* 주문 · 반품·교환 · 환불 상세가 함께 쓰는 조각 */

/** 제목 옆 — [복사]와 종류 */
export function NumberMeta(props: { number: string; note?: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-4">
      <CopyButton text={props.number} />
      {props.note}
    </span>
  );
}

/** 상세를 불러오는 중이거나 불러오지 못했을 때 */
export function DetailPlaceholder(props: {
  title: string;
  listPath: string;
  backLabel: string;
  isError: boolean;
  onRetry: () => unknown;
}) {
  const { title, listPath, backLabel, isError, onRetry } = props;
  return (
    <>
      <DetailTitleBar title={title} listPath={listPath} backLabel={backLabel} />
      <div className="flex min-h-[480px] w-full flex-1 flex-col rounded-[8px] border border-sz-n-200 bg-white">
        {isError ? (
          <PanelEmpty
            title="내용을 불러오지 못했습니다"
            action={
              <button
                type="button"
                className={PANEL_BTN}
                onClick={() => void onRetry()}
              >
                다시 불러오기
              </button>
            }
          >
            번호가 맞는지 확인하고 잠시 뒤 다시 시도해 주세요
          </PanelEmpty>
        ) : (
          <PanelEmpty>불러오는 중…</PanelEmpty>
        )}
      </div>
    </>
  );
}

export interface DealInfo {
  brandName: string;
  marketId: number | null;
  groupBuyId: number | null;
  groupBuyTitle: string | null;
  creatorId: number | null;
  creatorName: string | null;
}

/** 상세 왼쪽 맨 위 — 브랜드 · 공구 · 인플루언서 */
export function DealHeading(props: { deal: DealInfo; children?: ReactNode }) {
  const { deal, children } = props;
  return (
    <div className="mb-2.5">
      <div className="flex items-center gap-2.5">
        <h2 className="text-[15px] font-semibold leading-6 text-sz-n-900">
          {deal.brandName}
        </h2>
        {deal.marketId !== null && (
          <PanelLink to={brandPath(deal.marketId)} className="text-[13px]">
            브랜드 상세
          </PanelLink>
        )}
        {children && (
          <span className="ml-auto flex items-center gap-5">{children}</span>
        )}
      </div>
      {deal.groupBuyTitle && (
        <p className="text-[13px] leading-6 text-sz-n-600">
          {deal.groupBuyId !== null ? (
            <PanelLink to={groupBuyPath(deal.groupBuyId)}>
              {deal.groupBuyTitle}
            </PanelLink>
          ) : (
            deal.groupBuyTitle
          )}
          {deal.creatorId !== null && deal.creatorName && (
            <>
              {" · 인플루언서 "}
              <PanelLink to={creatorPath(deal.creatorId)}>
                {deal.creatorName}
              </PanelLink>
            </>
          )}
        </p>
      )}
    </div>
  );
}

/** 송장 한 장 — 택배사 이름 · 번호 · [복사] · 택배사 조회 */
export function InvoiceText(props: {
  carrier: DeliveryCarrier | null;
  carrierLabel: string | null;
  trackingNumber: string;
}) {
  const { carrier, carrierLabel, trackingNumber } = props;
  const url = trackingUrlOf(carrier, trackingNumber);
  return (
    <>
      {carrierLabel} {formatInvoice(trackingNumber)}
      <CopyButton text={trackingNumber} />
      {url && (
        <>
          {/* 줄이 바뀌면 들여쓰지 않게 여백 대신 빈칸으로 띄운다 */}
          {"\u2002"}
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className={cn(
              LINK_CLASS,
              "inline-block whitespace-nowrap text-[12px]"
            )}
          >
            택배사 조회 ↗
          </a>
        </>
      )}
    </>
  );
}

export interface ProductRow {
  key: string | number;
  name: string;
  optionName: ReactNode;
  quantity: string;
  amount: number;
  /** 상품 이름 옆 12px 회색 — 「반품 진행 중」 */
  note?: ReactNode;
}

/** 상품 · 옵션 · 수량 · 금액 */
export function ProductTable(props: {
  /** 첫 열 이름 — 「상품」 · 「반품할 상품」 */
  title?: string;
  rows: Array<ProductRow>;
  /** 배송비 — 알 수 없으면 줄을 두지 않는다 */
  deliveryFee?: number | null;
}) {
  const { title = "상품", rows, deliveryFee } = props;
  const cell = "border-b border-sz-n-100 py-3.5";
  return (
    <table className="w-full table-fixed text-left text-[12px] tabular-nums text-sz-n-900">
      <colgroup>
        <col />
        <col className="w-[26%]" />
        <col className="w-[90px]" />
        <col className="w-[110px]" />
      </colgroup>
      <thead className="text-sz-n-600">
        <tr className="[&>th]:border-b [&>th]:border-sz-n-200 [&>th]:py-2 [&>th]:font-medium">
          <th scope="col">{title}</th>
          <th scope="col">옵션</th>
          <th scope="col" className="text-right">
            수량
          </th>
          <th scope="col" className="text-right">
            금액
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key}>
            <td className={cn(cell, "break-keep pr-3")}>
              {row.name}
              {row.note && (
                <span className="ml-2 text-sz-n-600">{row.note}</span>
              )}
            </td>
            <td className={cn(cell, "break-keep pr-3 text-sz-n-600")}>
              {row.optionName ?? "—"}
            </td>
            <td className={cn(cell, "text-right")}>{row.quantity}</td>
            <td className={cn(cell, "text-right")}>{formatWon(row.amount)}</td>
          </tr>
        ))}
        {deliveryFee !== undefined && deliveryFee !== null && (
          <tr className="text-sz-n-600">
            <td colSpan={3} className="py-3">
              배송비
            </td>
            <td className="py-3 text-right">
              {deliveryFee > 0 ? formatWon(deliveryFee) : "무료"}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}

export interface AmountRow {
  label: string;
  note?: string;
  /** 빼는 돈은 음수 */
  amount: number;
}

/** 환불 금액이 어떻게 나왔는지 — 마지막 줄이 합계 */
export function AmountTable(props: {
  rows: Array<AmountRow>;
  totalLabel: string;
  total: number;
}) {
  const { rows, totalLabel, total } = props;
  return (
    <dl className="text-[12px] tabular-nums text-sz-n-900">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex justify-between gap-3 border-b border-sz-n-100 py-2.5"
        >
          <dt className="break-keep">
            {row.label}
            {row.note && <span className="ml-2 text-sz-n-600">{row.note}</span>}
          </dt>
          <dd className="shrink-0">
            {row.amount < 0
              ? `−${formatWon(-row.amount)}`
              : formatWon(row.amount)}
          </dd>
        </div>
      ))}
      <div className="flex justify-between gap-3 border-t border-sz-n-400 pt-2.5 text-[14px] font-semibold">
        <dt>{totalLabel}</dt>
        <dd>{formatWon(total)}</dd>
      </div>
    </dl>
  );
}

/** 받는 곳 | 결제 — 창이 좁아도 두 칸 */
export function TwoColumns(props: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-x-8 border-t border-sz-n-200 [&>section]:border-t-0">
      {props.children}
    </div>
  );
}

/** 값 옆 12px 회색 */
export function Note(props: { children: ReactNode }) {
  return (
    <small className="ml-2 text-[12px] text-sz-n-600">{props.children}</small>
  );
}

/** 브랜드 담당자 이름 · 전화와 운영팀 채널 — 전화해서 확인한 뒤 처리한다 */
export function BrandContactRow(props: { marketId: number | null }) {
  const { data } = useGetBrandMemberDetail(props.marketId);
  if (!data) return null;
  const { managerName, managerContact } = data.basicInfo;
  const { operatorThread } = data;
  return (
    <KvRow label="브랜드 담당자">
      {[managerName, managerContact].filter(Boolean).join(" ") || "—"}
      {managerContact && <CopyButton text={managerContact} />}
      {operatorThread && (
        <span className="block">
          <PanelLink to={threadPath(operatorThread.threadId)}>
            운영팀 채널
          </PanelLink>
        </span>
      )}
    </KvRow>
  );
}

/** 사진 묶음 — 누르면 크게 본다 */
export function PhotoStrip(props: {
  urls: Array<string>;
  label: string;
  onOpen: (index: number) => void;
}) {
  const { urls, label, onOpen } = props;
  if (urls.length === 0) return null;
  return (
    <div className="mt-2.5 flex flex-wrap gap-2">
      {urls.map((url, index) => (
        <button
          key={url}
          type="button"
          aria-label={`${label} ${index + 1} 크게 보기`}
          onClick={() => onOpen(index)}
          className={`size-[104px] cursor-pointer overflow-hidden rounded-[6px] border border-sz-n-200 bg-sz-n-50 hover:border-sz-n-400 ${FOCUS_RING}`}
        >
          <img src={url} alt="" className="size-full object-cover" />
        </button>
      ))}
    </div>
  );
}

/** 고른 처리가 여럿일 때의 진한 글자 — 창 안 첫 문장에 쓴다 */
export function DialogLead(props: { children: ReactNode }) {
  return (
    <p className="m-0 break-keep text-[13px] leading-[1.7] text-sz-n-900 [&_b]:font-semibold">
      {props.children}
    </p>
  );
}
