import { PanelSection } from "@/common/components/Panel/PanelSide";
import { LINK_CLASS, TEXT_FAINT } from "@/common/components/Panel/panelStyle";
import { formatDue } from "@/common/utils/dueText";
import type { AdminGroupBuyListItem } from "@/features/groupBuy/types";
import type { MemberSide } from "@/features/memberShared/services/memberRelatedService";
import { groupBuyPath } from "@/features/memberShared/utils/related";
import { Link } from "react-router-dom";

/** 시안 요약의 「진행 중 공구 N」 — 끝나는 날이 가까운 순. 0건이면 제목도 없다 */
export function SellingGroupBuySection(props: {
  side: MemberSide;
  total: number;
  items: Array<AdminGroupBuyListItem> | undefined;
  isError: boolean;
}) {
  const { side, total, items, isError } = props;
  if (total === 0) return null;

  return (
    <PanelSection title={`진행 중 공구 ${total}`}>
      {items ? (
        <ul className="text-[13px]">
          {items.map((row) => (
            <li
              key={row.groupBuyId}
              className="flex h-[30px] items-center justify-between gap-3"
            >
              <Link
                to={groupBuyPath(row.groupBuyId)}
                className={`${LINK_CLASS} min-w-0 truncate`}
              >
                {row.title} ·{" "}
                {side === "brand" ? row.creatorName : row.brandName}
              </Link>
              <span className="shrink-0 text-[12px] tabular-nums text-sz-n-600">
                {row.status !== "IN_PROGRESS" && `${row.statusLabel} · `}
                {formatDue(row.endAt).text}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={`text-[13px] leading-5 ${TEXT_FAINT}`}>
          {isError ? "목록을 불러오지 못했습니다" : "불러오는 중…"}
        </p>
      )}
    </PanelSection>
  );
}
