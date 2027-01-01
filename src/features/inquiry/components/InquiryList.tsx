import {
  SideList,
  SideNote,
  SideRow,
} from "@/common/components/Panel/SideList";
import { DueLabel } from "@/common/components/Panel/DueText";
import { useBusinessHolidays } from "@/common/hooks/useDue";
import { formatEventTime } from "@/common/utils/dueText";
import type { InquiryListItem } from "@/features/inquiry/types/inquiry";
import { getAnswerDue } from "@/features/inquiry/utils/answerDue";
import { cn } from "@/lib/utils";

const BRAND_CHECK_LABEL = {
  REQUESTED: "브랜드 확인 중",
  ANSWERED: "브랜드 답변 도착",
  CLOSED: null,
};

/** 시안 06 왼쪽 목록 — 이름 · 유형 · 기한(답변한 문의는 접수 시각), 둘째 줄은 문의 첫머리 */
export default function InquiryList(props: {
  rows: Array<InquiryListItem>;
  selectedId: number | null;
  onSelect: (inquiryId: number) => void;
  scrollKey: string;
  emptyText: string;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
}) {
  const { rows, selectedId, onSelect, emptyText, ...scroll } = props;
  const holidays = useBusinessHolidays();

  return (
    <SideList {...scroll}>
      {rows.length === 0 && <SideNote>{emptyText}</SideNote>}
      {rows.map((row) => {
        const isOn = row.inquiryId === selectedId;
        const due =
          row.status === "WAITING" ? getAnswerDue(row, holidays) : null;
        const isDispute = row.claimId !== null;
        const label = isDispute
          ? "반품 반려 이의"
          : row.sanctionAppeal
            ? "이용 정지 이의 신청"
            : row.status === "WAITING" && row.brandCheckState
              ? BRAND_CHECK_LABEL[row.brandCheckState]
              : null;
        return (
          <SideRow
            key={row.inquiryId}
            isOn={isOn}
            onSelect={() => onSelect(row.inquiryId)}
            className={cn(
              "border-b border-sz-n-200 px-4 py-3 leading-[21px]",
              isOn ? "bg-white" : "hover:bg-sz-n-100"
            )}
          >
            <span className="flex items-baseline gap-2">
              <b
                className={cn(
                  "truncate text-[13px] font-semibold",
                  isOn ? "text-sz-accent-600" : "text-sz-n-900"
                )}
              >
                {row.writerName}
              </b>
              <span className="shrink-0 text-[12px] text-sz-n-600">
                {row.sanctionAppeal ? "이용 정지" : row.typeName}
              </span>
              <span className="ml-auto shrink-0 text-[12px] tabular-nums text-sz-n-600">
                {due && isDispute ? (
                  "반품·교환에서 판정"
                ) : due ? (
                  <DueLabel due={{ ...due, date: "" }} />
                ) : (
                  formatEventTime(row.createdAt)
                )}
              </span>
            </span>
            <span className="block truncate text-[13px] text-sz-n-700">
              {label && (
                <b className="mr-1.5 font-semibold text-sz-n-900">{label}</b>
              )}
              {row.content}
            </span>
          </SideRow>
        );
      })}
    </SideList>
  );
}
