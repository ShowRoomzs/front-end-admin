import { adminRefundService } from "@/features/refund/services/adminRefundService";
import type { RefundItem, RefundTab } from "@/features/refund/types";

/** 서버 쪽 크기 상한 */
const PAGE_SIZE = 100;

export interface ActiveRefunds {
  /** 운영자가 할 일 — 먼저 생긴 것부터 */
  tasks: Array<RefundItem>;
  /** PG 결과나 소비자의 계좌를 기다리는 건 */
  waiting: Array<RefundItem>;
}

async function fetchTab(tab: RefundTab, userId: number | undefined) {
  const items: Array<RefundItem> = [];
  for (let page = 1; ; page += 1) {
    const data = await adminRefundService.getList({
      tab,
      userId,
      sort: "LATEST",
      page,
      size: PAGE_SIZE,
    });
    items.push(...data.content);
    if (!data.pageInfo.hasNext) return items;
  }
}

/** 보낼 계좌를 아직 모르는 송금 — 목록에는 계좌가 없어 상세로 본다. 문의로 계좌를 받았을 수 있으면 할 일이다 */
async function isAccountMissing(item: RefundItem) {
  if (item.method !== "BANK_TRANSFER") return false;
  try {
    const { transfer } = await adminRefundService.getDetail(item.refundTaskId);
    return !transfer?.suggestedAccount && transfer?.linkedInquiryId == null;
  } catch {
    return false;
  }
}

/** 아직 끝나지 않은 환불을 모두 받아 「처리할 일」과 「기다리는 중」으로 나눈다 */
export async function fetchActiveRefunds(
  userId?: number
): Promise<ActiveRefunds> {
  const { tabs } = await adminRefundService.getSummary();
  const lists = await Promise.all(
    (["FAILED", "PENDING"] as const)
      .filter((tab) => (tabs[tab]?.count ?? 0) > 0)
      .map((tab) => fetchTab(tab, userId))
  );
  const items = lists
    .flat()
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const isWaiting = await Promise.all(
    items.map(
      async (item) =>
        item.status === "EXECUTING" || (await isAccountMissing(item))
    )
  );
  return {
    tasks: items.filter((_, index) => !isWaiting[index]),
    waiting: items.filter((_, index) => isWaiting[index]),
  };
}
