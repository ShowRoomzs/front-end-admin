import type {
  AdminContractDetail,
  ContractItem,
} from "@/features/contract/types";
import {
  isDiscountOver,
  isFixedFeeOver,
  isPeriodOver,
  isRewardOver,
} from "@/features/contract/utils/view";

/*
  서버가 준 계약서 글(`document-html`) 안의 자리 찾기.
  값마다 `<span data-k="변수 이름">`이 붙고 상품 값은 이름 뒤에 상품 순서(0부터)가 온다.
*/

/** 오른쪽 항목 → 계약서 글의 변수 이름(앞에서부터 있는 것을 쓴다) */
const DATA_KEYS: Record<string, Array<string>> = {
  period: ["공구_시작일시", "공구_시작일시_짧게"],
  fee: ["고정지급비_금액", "고정지급비_지급시점"],
  content: ["게시_피드수"],
  preReview: ["브랜드사전검수"],
  secondary: ["2차활용권"],
  sample: ["샘플제공"],
  note: ["비고"],
};

function keysOf(detail: AdminContractDetail, key: string): Array<string> {
  const index = detail.items.findIndex(
    (item) => `item-${item.contractItemId}` === key
  );
  return index >= 0 ? [`상품명${index}`] : (DATA_KEYS[key] ?? []);
}

const markOf = (doc: Document, name: string) =>
  doc.querySelector<HTMLElement>(`[data-k="${CSS.escape(name)}"]`);

/** 계약서 글에서 그 항목이 적힌 자리 — 세금은 변수가 없어 리워드 원천징수를 적은 항을 찾는다 */
export function findDocumentMark(
  doc: Document,
  detail: AdminContractDetail,
  key: string
): HTMLElement | null {
  for (const name of keysOf(detail, key)) {
    const mark = markOf(doc, name);
    if (mark) return mark;
  }
  if (key === "tax") {
    return (
      [...doc.querySelectorAll<HTMLElement>("li")].find((line) =>
        /리워드[^.]*원천징수/.test(line.textContent ?? "")
      ) ?? null
    );
  }
  return null;
}

/** 1개당 금액은 옵션마다 한 줄이고, 옵션이 없는 상품은 `_0` 한 줄이다 */
function rewardKeys(item: ContractItem, index: number): Array<string> {
  if (item.rewardRate !== null || !item.options?.length)
    return isRewardOver(item)
      ? [`리워드율${index}`, `개당리워드${index}_0`]
      : [];
  return item.options.flatMap((option, order) =>
    isRewardOver(item, option) ? [`개당리워드${index}_${order}`] : []
  );
}

/** 검토에서 한 번 더 볼 값 — 기준을 넘은 값의 변수 이름 */
export function overDataKeys(detail: AdminContractDetail): Array<string> {
  return [
    ...(isPeriodOver(detail)
      ? [
          "공구_시작일시",
          "공구_종료일시",
          "공구_시작일시_짧게",
          "공구_종료일시_짧게",
        ]
      : []),
    ...(isFixedFeeOver(detail.fixedFee)
      ? ["고정지급비_금액", "고정지급비_금액_한글"]
      : []),
    ...detail.items.flatMap((item, index) => [
      ...(isDiscountOver(item) ? [`공구가${index}`] : []),
      ...rewardKeys(item, index),
    ]),
  ];
}
