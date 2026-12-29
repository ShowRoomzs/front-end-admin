import type { Recipient } from "@/features/thread/services/broadcastMock";

/** 「브랜드 7곳 · 인플루언서 8명」 */
export function countRecipients(recipients: Array<Recipient>) {
  const brands = recipients.filter((item) => item.kind === "BRAND").length;
  const influencers = recipients.length - brands;
  return [
    brands > 0 && `브랜드 ${brands.toLocaleString()}곳`,
    influencers > 0 && `인플루언서 ${influencers.toLocaleString()}명`,
  ]
    .filter(Boolean)
    .join(" · ");
}
