/** 「브랜드 7곳 · 인플루언서 8명」 */
export function formatRecipientCount(brands: number, influencers: number) {
  return [
    brands > 0 && `브랜드 ${brands.toLocaleString()}곳`,
    influencers > 0 && `인플루언서 ${influencers.toLocaleString()}명`,
  ]
    .filter(Boolean)
    .join(" · ");
}
