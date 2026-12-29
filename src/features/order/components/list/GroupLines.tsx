import type { AdminOrderGroupSummary } from "@/features/order/types";
import type { ReactNode } from "react";

/** 브랜드가 2곳이면 줄이지 않고 두 줄로 모두 적는다 */
export function GroupLines(props: {
  groups: Array<AdminOrderGroupSummary>;
  render: (group: AdminOrderGroupSummary) => ReactNode;
}) {
  const { groups, render } = props;
  return (
    <div className={groups.length > 1 ? "py-2.5" : undefined}>
      {groups.map((group) => (
        <span
          key={group.deliveryGroupId}
          className="block h-6 truncate leading-6"
        >
          {render(group)}
        </span>
      ))}
    </div>
  );
}
