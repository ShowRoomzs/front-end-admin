import { KvList, KvRow } from "@/common/components/Panel/PanelSide";
import { FOCUS_RING_INSET } from "@/common/components/Panel/panelStyle";
import { formatDateTimeShort } from "@/common/utils/formatDate";
import { TERMS_UNFAVORABLE_NOTICE_DAYS } from "@/features/terms/constants/params";
import type {
  TermsVersionDetail,
  TermsVersionHistoryItem,
} from "@/features/terms/types/terms";
import { versionPeriod } from "@/features/terms/utils/termsVersion";
import { cn } from "@/lib/utils";

/** 시안 `.tvs` — 버전 목록(최신순)과 고른 버전을 등록한 사람 · 시각 */
export default function TermsVersions(props: {
  versions: Array<TermsVersionHistoryItem>;
  selectedId: number | undefined;
  /** 고른 버전의 본문과 함께 오는 값 — 불리한 변경 · 등록 취소한 때 */
  detail: TermsVersionDetail | undefined;
  onSelect: (versionId: number) => void;
}) {
  const { versions, selectedId, detail, onSelect } = props;
  const selected = versions.find((item) => item.versionId === selectedId);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto pb-5 pt-2">
      <div className="mb-3.5 border-b border-sz-n-200 pb-2.5">
        {versions.map((item, index) => (
          <button
            key={item.versionId}
            type="button"
            aria-current={item.versionId === selectedId ? "true" : undefined}
            onClick={() => onSelect(item.versionId)}
            className={cn(
              "grid h-10 w-full cursor-pointer grid-cols-[52px_minmax(0,1fr)_auto] items-center px-6 text-left tabular-nums",
              FOCUS_RING_INSET,
              item.versionId === selectedId
                ? "bg-sz-accent-50"
                : "hover:bg-sz-n-50"
            )}
          >
            <b className="text-[14px] font-semibold text-sz-n-900">
              {item.version}
            </b>
            <span className="text-[13px] text-sz-n-700">
              {versionPeriod(versions, index)}
            </span>
            <span
              className={cn(
                "text-[13px]",
                item.status === "CANCELED"
                  ? "text-sz-n-600"
                  : item.status === "SCHEDULED"
                    ? "font-semibold text-sz-accent-600"
                    : "font-semibold text-sz-n-900"
              )}
            >
              {item.status === "EFFECTIVE" && "시행 중"}
              {item.status === "SCHEDULED" && "시행 예정"}
              {item.status === "CANCELED" && "등록 취소"}
            </span>
          </button>
        ))}
      </div>
      {selected && (
        <div className="px-6">
          <KvList>
            <KvRow label="등록">
              {formatDateTimeShort(selected.registeredAt)} ·{" "}
              {selected.registrantName}
            </KvRow>
            {detail?.unfavorableChange && (
              <KvRow label="고지 기간">
                {TERMS_UNFAVORABLE_NOTICE_DAYS}일 · 이용자에게 불리한 변경
              </KvRow>
            )}
            {detail?.canceledAt && (
              <KvRow label="등록 취소">
                {[formatDateTimeShort(detail.canceledAt), detail.canceledByName]
                  .filter(Boolean)
                  .join(" · ")}
              </KvRow>
            )}
          </KvList>
        </div>
      )}
    </div>
  );
}
