import { FOCUS_RING_INSET } from "@/common/components/Panel/panelStyle";
import type { TermsDocumentRow } from "@/features/terms/constants/documents";
import type {
  TermsDocumentDetail,
  TermsVersionHistoryItem,
} from "@/features/terms/types/terms";
import { dotDate } from "@/features/terms/utils/termsDate";
import { activeVersions } from "@/features/terms/utils/termsVersion";
import { cn } from "@/lib/utils";
import { Fragment } from "react";

const versionsOf = (
  detail: TermsDocumentDetail | undefined,
  status: TermsVersionHistoryItem["status"]
) => detail?.versions.filter((version) => version.status === status) ?? [];

/** 시안 `.tl` — 문서 8개를 대상마다 묶는다. 시행 중 · 시행 예정 · 작성 중을 이름 아래에 적는다 */
export default function TermsDocumentList(props: {
  rows: Array<TermsDocumentRow>;
  detailById: Map<number, TermsDocumentDetail>;
  selectedId: string | null;
  draftIds: Set<string>;
  onSelect: (id: string) => void;
}) {
  const { rows, detailById, selectedId, draftIds, onSelect } = props;

  return (
    <nav
      aria-label="문서"
      className="min-h-0 flex-1 overflow-y-auto pb-3 pt-1.5"
    >
      {rows.map((row, index) => {
        const detail = row.item
          ? detailById.get(row.item.documentId)
          : undefined;
        const isEmpty = activeVersions(detail?.versions ?? []).length === 0;
        const isOn = row.id === selectedId;
        return (
          <Fragment key={row.id}>
            {rows[index - 1]?.group !== row.group && (
              <h2 className="px-5 pb-1 pt-4 text-[12px] font-medium leading-[18px] text-sz-n-600">
                {row.group}
              </h2>
            )}
            <button
              type="button"
              aria-current={isOn ? "true" : undefined}
              onClick={() => onSelect(row.id)}
              className={cn(
                "block w-full cursor-pointer px-5 pb-2.5 pt-[9px] text-left tabular-nums",
                FOCUS_RING_INSET,
                isOn ? "bg-sz-accent-50" : "hover:bg-sz-n-50"
              )}
            >
              <b
                className={cn(
                  "block break-keep text-[14px] leading-[21px] text-sz-n-900",
                  isOn ? "font-semibold" : "font-medium"
                )}
              >
                {row.name}
              </b>
              {versionsOf(detail, "EFFECTIVE").map((version) => (
                <Line key={version.versionId}>
                  {version.version} · {dotDate(version.effectiveDate)}부터 시행
                  중
                </Line>
              ))}
              {versionsOf(detail, "SCHEDULED")
                .reverse()
                .map((version) => (
                  <Line key={version.versionId} tone="accent">
                    {version.version} · {dotDate(version.effectiveDate)} 시행
                    예정
                  </Line>
                ))}
              {isEmpty && <Line tone="warning">등록된 버전 없음</Line>}
              {draftIds.has(row.id) && (
                <Line tone="accent">
                  {isEmpty ? "첫 버전 작성 중" : "새 버전 작성 중"}
                </Line>
              )}
            </button>
          </Fragment>
        );
      })}
    </nav>
  );
}

function Line(props: {
  tone?: "accent" | "warning";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "block text-[12px] leading-[19px]",
        props.tone === "accent"
          ? "text-sz-accent-600"
          : props.tone === "warning"
            ? "font-semibold text-sz-warning-text"
            : "text-sz-n-600"
      )}
    >
      {props.children}
    </span>
  );
}
