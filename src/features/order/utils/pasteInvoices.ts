import type { ExceptionItem } from "@/features/order/exceptionTypes";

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

/** 붙여 넣은 글에서 주문번호가 있는 줄을 찾아 하위주문마다 송장번호를 뽑는다 */
export function parseInvoices(text: string, tasks: Array<ExceptionItem>) {
  const lines = text.split(/\r?\n/);
  const found = new Map<number, string>();
  tasks.forEach(({ deliveryGroupId, targetNumber }) => {
    const escaped = targetNumber.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(`(?<![\\w-])${escaped}(?![\\w-])`, "i");
    lines.forEach((line) => {
      if (!pattern.test(line)) return;
      const invoice = findInvoice(line.replace(pattern, " "));
      if (invoice) found.set(deliveryGroupId, invoice);
    });
  });
  return found;
}
