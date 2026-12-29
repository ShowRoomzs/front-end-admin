import { REFUND_ALL_DAYS } from "@/features/refund/constants/params";
import { adminRefundService } from "@/features/refund/services/adminRefundService";

const TABS = ["FAILED", "PENDING", "DONE"] as const;

/** 처리한 것과 처리하지 않은 것을 한 번에 찾는다 — 번호가 똑같아야 찾으므로 한 쪽이면 충분하다 */
export async function searchRefunds(keyword: string) {
  const pages = await Promise.all(
    TABS.map((tab) =>
      adminRefundService.getList({
        tab,
        keyword: /^(rfd|ord)-/i.test(keyword) ? keyword.toUpperCase() : keyword,
        days: tab === "DONE" ? REFUND_ALL_DAYS : undefined,
        sort: "LATEST",
        page: 1,
        size: 100,
      })
    )
  );
  return pages.flatMap((page) => page.content);
}
