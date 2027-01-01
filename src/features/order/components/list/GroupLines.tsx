import type { AdminOrderGroupSummary } from "@/features/order/types";
import type { ReactNode } from "react";

/** 브랜드가 2곳이면 줄이지 않고 두 줄로 모두 적는다 */
export function GroupLines(props: {
  groups: Array<AdminOrderGroupSummary>;
  render: (group: AdminOrderGroupSummary) => ReactNode;
  /** 송장이 여러 장인 브랜드는 그만큼 줄을 차지한다 */
  lineCount?: (group: AdminOrderGroupSummary) => number;
}) {
  const { groups, render, lineCount = () => 1 } = props;
  const total = groups.reduce((sum, group) => sum + lineCount(group), 0);
  return (
    <div className={total > 1 ? "py-2.5" : undefined}>
      {groups.map((group) => (
        <span
          key={group.deliveryGroupId}
          className="block truncate leading-6"
          style={{ height: lineCount(group) * 24 }}
        >
          {render(group)}
        </span>
      ))}
    </div>
  );
}

/** 여러 줄인 주문에서 한 번만 적는 칸(주문번호 · 받는 사람) — 첫 줄에 맞춘다 */
export function FirstLine(props: {
  groups: Array<AdminOrderGroupSummary>;
  lineCount?: (group: AdminOrderGroupSummary) => number;
  children: ReactNode;
}) {
  const { groups, lineCount = () => 1, children } = props;
  const total = groups.reduce((sum, group) => sum + lineCount(group), 0);
  if (total < 2) return children;
  return (
    <div
      className="truncate py-2.5 leading-6"
      style={{ height: total * 24 + 20 }}
    >
      {children}
    </div>
  );
}
