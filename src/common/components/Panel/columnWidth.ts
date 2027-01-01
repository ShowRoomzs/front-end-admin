/** 창 폭에 따라 `narrowWidth`에서 `width`까지 넓어지는 열 폭 */
export function columnWidth(column: {
  width?: number | `${number}%`;
  narrowWidth?: number;
}): number | string | undefined {
  const { width, narrowWidth } = column;
  if (typeof width !== "number" || !narrowWidth) return width;
  const growth = (width - narrowWidth) / (1440 - 1280);
  return `clamp(${narrowWidth}px, ${narrowWidth}px + (100vw - 1280px) * ${growth}, ${width}px)`;
}
