import { PanelSection } from "@/common/components/Panel/PanelSide";
import { LINK_CLASS, TEXT_FAINT } from "@/common/components/Panel/panelStyle";
import { useFormatDue } from "@/common/hooks/useDue";
import type { AdminGroupBuyListItem } from "@/features/groupBuy/types";
import {
  isPostExposureSuspended,
  POST_SUSPENDED_LABEL,
} from "@/features/groupBuy/utils/view";
import { useStopRequests } from "@/features/memberShared/hooks/useStopRequests";
import type { MemberSide } from "@/features/memberShared/services/memberRelatedService";
import { groupBuyPath } from "@/features/memberShared/utils/related";
import { Link } from "react-router-dom";

/** 판매 중이라도 눈여겨봐야 할 상태 — 「노출 중지」 · 「중단 예정」 · 「중단 요청」 */
function attention(row: AdminGroupBuyListItem, request: string | undefined) {
  if (isPostExposureSuspended(row.postStatus)) return POST_SUSPENDED_LABEL;
  if (row.status !== "IN_PROGRESS") return row.statusLabel;
  return request ?? null;
}

/** 시안 요약의 「판매 중인 공구 N」 — 끝나는 날이 가까운 순. 0건이면 제목도 없다 */
export function SellingGroupBuySection(props: {
  side: MemberSide;
  total: number;
  items: Array<AdminGroupBuyListItem> | undefined;
  isError: boolean;
}) {
  const { side, total, items, isError } = props;
  const formatDue = useFormatDue();
  const requests = useStopRequests(total > 0);
  if (total === 0) return null;

  return (
    <PanelSection title={`판매 중인 공구 ${total}`}>
      {items ? (
        <ul className="text-[13px]">
          {items.map((row) => {
            const note = attention(row, requests.get(row.groupBuyId));
            return (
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
                  {note && (
                    <>
                      <b className="font-semibold text-sz-warning-text">
                        {note}
                      </b>
                      {" · "}
                    </>
                  )}
                  {formatDue(row.endAt).text}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={`text-[13px] leading-5 ${TEXT_FAINT}`}>
          {isError ? "목록을 불러오지 못했습니다" : "불러오는 중…"}
        </p>
      )}
    </PanelSection>
  );
}
