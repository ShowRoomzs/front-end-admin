import { REFUND_ALL_DAYS } from "@/features/refund/constants/params";
import { adminRefundService } from "@/features/refund/services/adminRefundService";

/** 한 소비자의 환불은 많지 않아 상태마다 한 쪽이면 충분하다. 할 일이 먼저 온다 */
export async function fetchConsumerRefunds(userId: number) {
  const pages = await Promise.all(
    (["FAILED", "PENDING", "DONE"] as const).map((tab) =>
      adminRefundService.getList({
        tab,
        userId,
        days: tab === "DONE" ? REFUND_ALL_DAYS : undefined,
        page: 1,
        size: 100,
      })
    )
  );
  return pages.flatMap((page) => page.content);
}
