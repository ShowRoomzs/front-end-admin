import {
  Article,
  Value,
} from "@/features/contract/components/detail/PaperParts";
import { PAPER, TABLE } from "@/features/contract/components/detail/paperStyle";
import {
  CONTRACT_V19_ARTICLES,
  CONTRACT_V19_INTRO,
} from "@/features/contract/constants/contractV19";
import type {
  AdminContractDetail,
  ContractItem,
  ContractItemOption,
  FixedFeeTrigger,
} from "@/features/contract/types";
import { longDate } from "@/features/contract/utils/datetime";
import { koreanAmount } from "@/features/contract/utils/format";
import {
  isDiscountOver,
  isFixedFeeOver,
  isPeriodOver,
  isRewardOver,
  sampleFeeText,
} from "@/features/contract/utils/view";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const number = (value: number | null) => value?.toLocaleString() ?? "–";
const count = (value: number | null) => value ?? 0;

/** 제7조② 지급 기준일 — 생성 규격 v1.9 §4-4의 인쇄 문구 그대로 */
const FEE_TRIGGER_TEXT: Record<FixedFeeTrigger, string> = {
  CONTRACT_SIGNED:
    "본 계약이 성립한 날(제3조 제1항에 따라 갑과 을이 모두 전자서명을 마친 날을 말한다)",
  POST_REGISTERED:
    "게시물 등록이 완료된 날(공동구매 오픈 승인 후 게시물이 노출된 날을 말한다)",
  GROUP_BUY_ENDED: "공동구매가 종료(중단을 포함한다)된 날",
  SETTLEMENT_COMPLETED:
    "정산이 완료된 날(정산에 따른 지급이 완료된 날을 말한다)",
};

/** 제5조 표에서 추가금이 있는 옵션 — 「2개 세트 (+3,000원)」 */
function optionName(option: ContractItemOption) {
  const extra = option.optionExtraPrice ?? 0;
  const name = option.variantName || "기본";
  if (extra === 0) return name;
  return `${name} (${extra > 0 ? "+" : "−"}${number(Math.abs(extra))}원)`;
}

/** 옵션 줄이 없는 상품은 상품에 적힌 값으로 한 줄을 그린다 */
const optionRows = (item: ContractItem): Array<ContractItemOption> =>
  item.options.length > 0
    ? item.options
    : [
        {
          contractItemOptionId: 0,
          variantId: null,
          variantName: null,
          optionExtraPrice: null,
          salePrice: item.groupBuyPrice,
          minQuantity: item.minQuantity,
          unitReward: item.unitReward,
        },
      ];

function ProductTable({ items }: { items: Array<ContractItem> }) {
  return (
    <table className={TABLE}>
      <thead>
        <tr>
          <th>상품명</th>
          <th className="w-[64px]">
            정가
            <br />
            (원)
          </th>
          <th className="w-[96px]">
            공구가
            <br />
            (원, 부가세 포함)
          </th>
          <th className="w-[72px]">
            1개당
            <br />
            리워드(원)
          </th>
          <th className="w-[96px]">옵션</th>
          <th className="w-[60px]">
            최소
            <br />
            물량(개)
          </th>
        </tr>
      </thead>
      <tbody>
        {items.flatMap((item) =>
          optionRows(item).map((option, index, rows) => (
            <tr
              key={`${item.contractItemId}-${option.contractItemOptionId}`}
              className="tabular-nums"
            >
              {index === 0 && (
                <>
                  <td rowSpan={rows.length}>
                    <Value>{item.productName ?? "–"}</Value>
                  </td>
                  <td rowSpan={rows.length} className="text-right">
                    <Value>{number(item.regularPrice)}</Value>
                  </td>
                  <td rowSpan={rows.length} className="text-right">
                    <Value isOver={isDiscountOver(item)}>
                      {number(item.groupBuyPrice)}
                    </Value>
                  </td>
                </>
              )}
              <td className="text-right">
                <Value
                  jump={index === 0 ? `item-${item.contractItemId}` : undefined}
                  isOver={isRewardOver(item, option)}
                >
                  {number(option.unitReward)}
                </Value>
              </td>
              <td>{optionName(option)}</td>
              <td className="text-right">
                <Value>{number(option.minQuantity)}</Value>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}

/** 표 한 줄 — 가운데 정렬 */
function ValueTable(props: { heads: Array<string>; cells: Array<ReactNode> }) {
  return (
    <table className={cn(TABLE, "text-center")}>
      <thead>
        <tr>
          {props.heads.map((head) => (
            <th key={head}>{head}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          {props.cells.map((cell, index) => (
            <td key={props.heads[index]}>{cell}</td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

const CLAUSE_MARK = /^[①-⑳]\s*/;
const SUB_MARK = /^\s+\d+\.\s*/;

/** 항과 호 — 「①」이 없는 조(제21조)는 문단 하나로 그린다 */
function Clauses(props: { lead?: Array<ReactNode>; lines: Array<string> }) {
  const { lead = [], lines } = props;
  if (lead.length === 0 && !CLAUSE_MARK.test(lines[0])) {
    return <p>{lines[0]}</p>;
  }
  const clauses: Array<{ text: string; subs: Array<string> }> = [];
  lines.forEach((line) => {
    if (SUB_MARK.test(line)) {
      clauses[clauses.length - 1].subs.push(line.replace(SUB_MARK, ""));
    } else {
      clauses.push({ text: line.replace(CLAUSE_MARK, ""), subs: [] });
    }
  });
  return (
    <ol className="list-decimal pl-5 [&_li]:mb-1">
      {lead.map((clause, index) => (
        <li key={`lead-${index}`}>{clause}</li>
      ))}
      {clauses.map(({ text, subs }) => (
        <li key={text}>
          {text === REWARD_TAX_CLAUSE ? <RewardTaxClause /> : text}
          {subs.length > 0 && (
            <ol className="mt-1 list-decimal pl-5">
              {subs.map((sub) => (
                <li key={sub}>{sub}</li>
              ))}
            </ol>
          )}
        </li>
      ))}
    </ol>
  );
}

/** 제6조④ — 오른쪽 「리워드 세금」이 찾아오는 자리 */
const REWARD_TAX_CLAUSE = CONTRACT_V19_ARTICLES.find(
  ({ code }) => code === "REWARD_SETTLEMENT"
)?.lines[3].replace(CLAUSE_MARK, "");
const REWARD_TAX_HEAD = "을이 사업자가 아닌 경우";

const RewardTaxClause = () => (
  <>
    <Value jump="tax" isPlain>
      {REWARD_TAX_HEAD}
    </Value>
    {REWARD_TAX_CLAUSE?.slice(REWARD_TAX_HEAD.length)}
  </>
);

/**
 * 양식 v1.9 계약서(AJ-69 · AK-132) — 조항 전문에 이 계약의 값을 채운다.
 * 당사자의 이름과 이메일 말고는 서버가 주지 않아 다운로드한 계약서에서 본다.
 */
export default function ContractPaperV19(props: {
  detail: AdminContractDetail;
}) {
  const { detail } = props;
  const { contract, review, items, content, fixedFee } = detail;
  const hasFee = !!fixedFee.amount;
  const isAllowed = !!content.secondaryUseAllowed;

  /** 조마다 앞에 채우는 값 — 표 · 문단은 `before`, 값이 든 항은 `lead` */
  const filled: Record<
    string,
    { before?: ReactNode; lead?: Array<ReactNode> }
  > = {
    PERIOD: {
      lead: [
        <>
          공동구매명: <Value>{contract.title ?? "–"}</Value>
        </>,
        <>
          기간:{" "}
          <Value jump="period" isOver={isPeriodOver(detail)}>
            {longDate(contract.startAt)}
          </Value>
          부터 <Value>{longDate(contract.endAt)}</Value>까지
        </>,
      ],
    },
    PRODUCTS: { before: <ProductTable items={items} /> },
    FIXED_FEE: {
      lead: [
        <>
          갑은 을에게 원고료(고정 지급) 금{" "}
          <Value jump="fee" isOver={isFixedFeeOver(fixedFee)}>
            {koreanAmount(fixedFee.amount ?? 0)}
          </Value>
          원(₩<Value>{number(fixedFee.amount)}</Value>)을 지급한다. 원고료(고정
          지급)는 판매 실적과 관계없이 지급하며 리워드와 별개이다.
        </>,
        <>
          갑은{" "}
          <Value>
            {fixedFee.trigger ? FEE_TRIGGER_TEXT[fixedFee.trigger] : "–"}
          </Value>
          부터 7영업일 이내에 을이 지정한 계좌로 원고료(고정 지급)를 지급한다.
        </>,
      ],
    },
    CONTENT: {
      before: (
        <ValueTable
          heads={["채널", "피드", "릴스", "스토리", "사전 검수"]}
          cells={[
            "인스타그램",
            <>
              <Value jump="content">{count(content.feedCount)}</Value>건
            </>,
            <>
              <Value>{count(content.reelsCount)}</Value>건
            </>,
            <>
              <Value>{count(content.storyCount)}</Value>건
            </>,
            <Value jump="preReview">
              {content.brandPreReview ? "있음" : "없음"}
            </Value>,
          ]}
        />
      ),
    },
    SECONDARY_USE: {
      before: (
        <ValueTable
          heads={["2차 활용", "기간", "범위"]}
          cells={[
            <Value jump="secondary">{isAllowed ? "허용" : "불허"}</Value>,
            <Value>
              {!isAllowed
                ? "—"
                : content.secondaryUsePeriodType === "UNLIMITED"
                  ? "무기한"
                  : `${content.secondaryUseMonths ?? "–"}개월`}
            </Value>,
            <Value>
              {!isAllowed
                ? "—"
                : content.note
                  ? "제28조 비고에 적은 대로"
                  : "따로 정하지 않음"}
            </Value>,
          ]}
        />
      ),
    },
    SAMPLE_SUPPLY: {
      before: (
        <ValueTable
          heads={["샘플", "구성", "비용"]}
          cells={[
            <Value jump="sample">
              {content.sampleProvided === null
                ? "–"
                : content.sampleProvided
                  ? "제공"
                  : "제공 안 함"}
            </Value>,
            <Value>
              {content.sampleProvided
                ? content.sampleComposition || "따로 정하지 않음"
                : "—"}
            </Value>,
            <Value>
              {content.sampleProvided ? (sampleFeeText(detail) ?? "–") : "—"}
            </Value>,
          ]}
        />
      ),
    },
    REMARKS: {
      before: (
        <p className="my-2 whitespace-pre-line border border-sz-n-300 px-2 py-1.5 text-[12px] leading-[18px]">
          <Value jump="note">{content.note || "없음"}</Value>
        </p>
      ),
    },
  };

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
      <p className="mt-3">{CONTRACT_V19_INTRO}</p>
      {CONTRACT_V19_ARTICLES.map(({ code, title, lines }) => (
        <Article key={code} title={title}>
          {code === "FIXED_FEE" && !hasFee ? (
            <p>
              본 계약에는 <Value jump="fee">원고료(고정 지급)가 없다</Value>.
            </p>
          ) : (
            <>
              {filled[code]?.before}
              <Clauses lead={filled[code]?.lead} lines={lines} />
            </>
          )}
        </Article>
      ))}
    </article>
  );
}
