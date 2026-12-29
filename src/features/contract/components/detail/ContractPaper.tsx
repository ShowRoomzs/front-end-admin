import {
  isFixedFeeOver,
  isPeriodOver,
  isDiscountOver,
  isRewardOver,
  joinDot,
  sampleText,
  secondaryUseText,
} from "@/features/contract/utils/view";
import type { AdminContractDetail } from "@/features/contract/types";
import { parseServerDateTime } from "@/common/utils/formatDate";
import { LINK_CLASS } from "@/common/components/Panel/panelStyle";
import { formatPercent } from "@/features/contract/utils/format";
import { cn } from "@/lib/utils";
import { createContext, useContext } from "react";
import type { ReactNode, RefObject } from "react";

const ActiveKey = createContext<string | null>(null);

const longDate = (value: string | null, hasTime = true) =>
  value
    ? parseServerDateTime(value).format(
        hasTime ? "YYYY년 MM월 DD일 HH:mm" : "YYYY년 MM월 DD일"
      )
    : "–";
const number = (value: number | null) => value?.toLocaleString() ?? "–";

/** 계약에서 정한 값 — 진한 글씨. 기준을 넘으면 노란 바탕, 오른쪽에서 눌러 찾아왔으면 파란 테두리 */
function Value(props: {
  jump?: string;
  isOver?: boolean;
  children: ReactNode;
}) {
  const { jump, isOver = false, children } = props;
  const isActive = useContext(ActiveKey) === jump && !!jump;
  return (
    <span
      data-jump={jump}
      className={cn(
        "-mx-0.5 rounded-[3px] px-0.5 py-px font-semibold text-sz-n-900",
        isOver && "bg-sz-warning-bg",
        isActive && "outline-2 outline-offset-1 outline-sz-accent-500"
      )}
    >
      {children}
    </span>
  );
}

const TABLE =
  "my-2 w-full border-collapse text-[12px] leading-[18px] [&_td]:border [&_td]:border-sz-n-300 [&_td]:px-2 [&_td]:py-1.5 [&_th]:border [&_th]:border-sz-n-300 [&_th]:bg-sz-n-100 [&_th]:px-2 [&_th]:py-1.5 [&_th]:font-normal [&_th]:text-sz-n-700";
const PAPER =
  "mx-auto max-w-[640px] break-keep border border-sz-n-200 bg-white px-11 text-[12.5px] leading-5 text-sz-n-700";

function Article(props: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5">
      <h3 className="mb-1.5 text-[13.5px] font-semibold text-sz-n-900">
        {props.title}
      </h3>
      {props.children}
    </section>
  );
}

const count = (value: number | null) => `${value ?? 0}건`;

/** 계약서에 적히는 값을 종이 모양으로 — 조항 전문을 화면에 주는 API는 아직 없다(AG-25) */
function Terms({ detail }: { detail: AdminContractDetail }) {
  const { contract, review, items, content, fixedFee, settlement } = detail;
  const hasFee = !!fixedFee.amount;

  return (
    <article className={cn(PAPER, "pb-12 pt-10")}>
      <h2 className="text-center text-[20px] font-bold leading-7 tracking-[6px] text-sz-n-900">
        공동구매 계약서
      </h2>
      <p className="mb-[18px] mt-1 text-center text-[12px] text-sz-n-600">
        계약번호 <Value>{contract.contractNumber ?? "–"}</Value> · 제출본 기준{" "}
        <Value>{longDate(review.requestedAt)}</Value>
      </p>
      <table className={TABLE}>
        <thead>
          <tr>
            <th className="w-28">구분</th>
            <th>갑(브랜드)</th>
            <th>을(인플루언서)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">이름</th>
            <td>
              <Value>{contract.brand.name}</Value>
            </td>
            <td>
              <Value>{contract.creator?.name ?? "–"}</Value>
            </td>
          </tr>
          <tr>
            <th scope="row">이메일</th>
            <td>
              <Value>{contract.brand.email ?? "–"}</Value>
            </td>
            <td>
              <Value>{contract.creator?.email ?? "–"}</Value>
            </td>
          </tr>
        </tbody>
      </table>

      <Article title="공동구매 기간">
        <p>
          공동구매명: <Value>{contract.title ?? "–"}</Value>
        </p>
        <p>
          기간:{" "}
          <Value jump="period" isOver={isPeriodOver(detail)}>
            {longDate(contract.startAt)}부터 {longDate(contract.endAt)}까지
          </Value>
        </p>
      </Article>

      <Article title="대상 상품">
        <table className={TABLE}>
          <thead>
            <tr>
              <th>상품명</th>
              <th className="w-[68px]">정가(원)</th>
              <th className="w-[68px]">공구가(원)</th>
              <th className="w-[62px]">리워드율</th>
              <th className="w-[76px]">1개당 리워드(원)</th>
              <th className="w-[64px]">최소 물량(개)</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.contractItemId} className="tabular-nums">
                <td>
                  <Value jump={`item-${item.contractItemId}`}>
                    {item.productName ?? "–"}
                  </Value>
                </td>
                <td className="text-right">
                  <Value>{number(item.regularPrice)}</Value>
                </td>
                <td className="text-right">
                  <Value isOver={isDiscountOver(item)}>
                    {number(item.groupBuyPrice)}
                  </Value>
                </td>
                <td className="text-center">
                  <Value isOver={isRewardOver(item)}>
                    {formatPercent(item.rewardRate)}
                  </Value>
                </td>
                <td className="text-right">
                  <Value>{number(item.unitReward)}</Value>
                </td>
                <td className="text-right">
                  <Value>{number(item.minQuantity)}</Value>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Article>

      <Article title="고정 지급비와 정산">
        <p>
          고정 지급비:{" "}
          <Value jump="fee" isOver={isFixedFeeOver(fixedFee)}>
            {hasFee
              ? `${number(fixedFee.amount)}원 · ${fixedFee.triggerLabel ?? "지급 시점 없음"}`
              : "없음"}
          </Value>
          {hasFee &&
            fixedFee.paymentBusinessDays !== null &&
            ` (${fixedFee.paymentBusinessDays}영업일 이내 지급)`}
        </p>
        <p>
          플랫폼 수수료{" "}
          <Value>{formatPercent(settlement.platformFeeRate)}</Value>
          {settlement.pgFeeRate !== null && (
            <>
              {" "}
              · 결제 수수료 <Value>{formatPercent(settlement.pgFeeRate)}</Value>
            </>
          )}
          {settlement.withholdingLabel && (
            <>
              {" "}
              · 리워드 세금 처리 <Value>{settlement.withholdingLabel}</Value>
            </>
          )}
        </p>
      </Article>

      <Article title="콘텐츠 제작 및 게시">
        <table className={cn(TABLE, "text-center")}>
          <thead>
            <tr>
              <th>피드</th>
              <th>릴스</th>
              <th>스토리</th>
              <th>게시 완료 기한</th>
              <th>게시 유지</th>
              <th>사전 검수</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <Value jump="content">{count(content.feedCount)}</Value>
              </td>
              <td>
                <Value>{count(content.reelsCount)}</Value>
              </td>
              <td>
                <Value>{count(content.storyCount)}</Value>
              </td>
              <td>
                <Value>{longDate(content.dueDate, false)}</Value>
              </td>
              <td>
                <Value>
                  {content.postRetentionDays
                    ? `${content.postRetentionDays}일`
                    : "–"}
                </Value>
              </td>
              <td>
                <Value jump="preReview">
                  {content.brandPreReview ? "있음" : "없음"}
                </Value>
              </td>
            </tr>
          </tbody>
        </table>
      </Article>

      <Article title="2차 활용">
        <p>
          <Value jump="secondary">{secondaryUseText(detail)}</Value>
          {content.secondaryUseAllowed && (
            <>
              {" "}
              · 범위{" "}
              <Value>{content.secondaryUseScope || "따로 정하지 않음"}</Value>
            </>
          )}
        </p>
      </Article>

      <Article title="샘플 제공">
        <p>
          <Value jump="sample">{sampleText(detail)}</Value>
        </p>
      </Article>

      <Article title="비고">
        <p className="whitespace-pre-line border border-sz-n-300 px-2 py-1.5">
          <Value jump="note">{content.note || "없음"}</Value>
        </p>
      </Article>
    </article>
  );
}

/** 계약 상품의 지금 고시 — 계약서에는 들어가지 않아 따로 둔다 */
function Notices({ detail }: { detail: AdminContractDetail }) {
  if (detail.productNotices.length === 0) return null;
  return (
    <article className={cn(PAPER, "mt-4 py-6")}>
      <h2 className="text-[13.5px] font-semibold text-sz-n-900">
        상품 정보 제공 고시
        <small className="ml-2 text-[12px] font-normal text-sz-n-600">
          지금 상품에 적힌 값
        </small>
      </h2>
      {detail.productNotices.map((notice) => (
        <section key={notice.productId} className="mt-4">
          <p>
            <Value jump={`notice-${notice.productId}`}>
              {notice.productName}
            </Value>{" "}
            {joinDot(notice.categoryPath.join(" › "), notice.noticeTypeLabel)}
          </p>
          <table className={TABLE}>
            <tbody>
              {notice.items.map((entry) => (
                <tr key={entry.key}>
                  <th scope="row" className="w-44 text-left">
                    {entry.label}
                  </th>
                  <td className="whitespace-pre-line [overflow-wrap:anywhere]">
                    {entry.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </article>
  );
}

/** 상세 왼쪽 칸(시안 `.dl0`) — 계약서. 오른쪽 항목을 누르면 `activeKey` 자리에 테두리가 생긴다 */
export default function ContractPaper(props: {
  detail: AdminContractDetail;
  activeKey: string | null;
  scrollRef: RefObject<HTMLDivElement | null>;
  canDownload: boolean;
  onDownload: () => void;
}) {
  const { detail, activeKey, scrollRef, canDownload, onDownload } = props;
  return (
    <div className="flex min-h-0 min-w-0 flex-col bg-sz-n-100">
      <div className="flex h-[46px] shrink-0 items-center justify-between border-b border-sz-n-200 bg-white px-5 text-[13px] text-sz-n-900">
        <p>
          <b className="font-semibold">계약서</b>
          <small className="ml-2 text-[12px] text-sz-n-600">
            진한 글씨가 이 계약에서 정한 값입니다
          </small>
        </p>
        {canDownload && (
          <button
            type="button"
            className={cn(LINK_CLASS, "text-[12px]")}
            onClick={onDownload}
          >
            다운로드
          </button>
        )}
      </div>
      <div
        ref={scrollRef}
        tabIndex={0}
        aria-label="계약서"
        className="min-h-0 flex-1 overflow-y-auto p-6 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sz-accent-500"
      >
        <p className="mx-auto mb-3 max-w-[640px] text-center text-[12px] text-sz-n-600">
          조항 전문을 여기에서 보는 기능은 준비 중입니다.
          {canDownload && " 다운로드한 계약서에서 볼 수 있습니다."}
        </p>
        <ActiveKey.Provider value={activeKey}>
          <Terms detail={detail} />
          <Notices detail={detail} />
        </ActiveKey.Provider>
      </div>
    </div>
  );
}
