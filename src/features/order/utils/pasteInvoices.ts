import type { OrderTodo } from "@/features/order/types";

const digits = (value: string) => value.replace(/\D/g, "");
const isPhone = (value: string) => /^01\d{8,9}$/.test(value);
/** 날짜(8자리)나 수량을 송장번호로 읽지 않는다 */
const MIN_LENGTH = 9;

function findInvoice(rest: string) {
  const found = (rest.match(/\d[\d-]*\d/g) ?? [])
    .map(digits)
    .filter((value) => value.length >= MIN_LENGTH && !isPhone(value));
  return found[found.length - 1];
}

/** 붙여 넣은 글에서 찾은 송장번호 */
export interface PastedInvoice {
  invoice: string;
  /** 그 줄의 글 — 상품마다 번호가 다르면 상품 이름을 여기서 찾는다 */
  line: string;
}

/** 붙여 넣은 글에서 주문번호가 있는 줄을 찾아 하위주문마다 송장번호를 뽑는다. 번호가 다른 줄이 여럿이면 모두 돌려준다 */
export function parseInvoices(text: string, tasks: Array<OrderTodo>) {
  const lines = text.split(/\r?\n/);
  const found = new Map<number, Array<PastedInvoice>>();
  tasks.forEach(({ deliveryGroupId, orderNumber }) => {
    const escaped = orderNumber.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(`(?<![\\w-])${escaped}(?![\\w-])`, "i");
    const rows = lines.flatMap((line) => {
      if (!pattern.test(line)) return [];
      const invoice = findInvoice(line.replace(pattern, " "));
      return invoice ? [{ invoice, line }] : [];
    });
    if (rows.length > 0) found.set(deliveryGroupId, rows);
  });
  return found;
}
