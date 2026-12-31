import EffectiveDatePicker from "@/features/terms/components/TermsEditor/EffectiveDatePicker";
import {
  TERMS_FIRST_VERSION,
  TERMS_REASON_MAX,
  TERMS_UNFAVORABLE_NOTICE_DAYS,
} from "@/features/terms/constants/params";
import type { TermsDraft } from "@/features/terms/types/draft";
import type { TermsVersionHistoryItem } from "@/features/terms/types/terms";
import {
  earliestEffectiveDate,
  versionError,
} from "@/features/terms/utils/termsVersion";
import type { ReactNode } from "react";

/** 본문의 시행일이 비었거나 고른 날짜와 다를 때 */
export interface BodyDateIssue {
  text: string;
  /** 비우면 날짜를 아직 고르지 않아 맞출 수 없다 */
  fixLabel?: string;
}

const LABEL_CLASS =
  "mb-1.5 mt-[18px] flex items-center text-[13px] font-semibold leading-5 text-sz-n-900";
const ERROR_CLASS = "mt-1.5 text-[12px] leading-[19px] text-sz-danger-text";

/** 시안 `.tf` — 새 버전의 번호 · 불리한 변경 · 시행일 · 개정 사유 */
export default function TermsRegisterForm(props: {
  draft: TermsDraft;
  versions: Array<TermsVersionHistoryItem>;
  hasReason: boolean;
  /** 서버가 개정 사유를 받는가(AJ-8) — 받지 않으면 적은 글이 사라지지 않게 막아 둔다 */
  canWriteReason: boolean;
  dateIssue: BodyDateIssue | null;
  onChange: (patch: Partial<TermsDraft>) => void;
  onFixDate: () => void;
}) {
  const {
    draft,
    versions,
    hasReason,
    canWriteReason,
    dateIssue,
    onChange,
    onFixDate,
  } = props;
  const isRevision = versions.length > 0;
  const error = versionError(draft.versionNumber, versions);

  const handleUnfavorable = (isUnfavorable: boolean) => {
    // 고지 기간이 늘어 고른 날이 너무 이르면 비운다 — 그대로 내면 서버가 거절한다
    const isTooEarly =
      draft.effectiveDate < earliestEffectiveDate(versions, isUnfavorable);
    onChange({
      isUnfavorable,
      ...(isTooEarly ? { effectiveDate: "" } : {}),
    });
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-5">
      <FieldLabel htmlFor="terms-version">버전</FieldLabel>
      {isRevision ? (
        <div className="flex items-center gap-1.5 text-[14px] text-sz-n-900">
          v
          <input
            id="terms-version"
            value={draft.versionNumber}
            maxLength={11}
            inputMode="decimal"
            aria-invalid={error !== null}
            onChange={(event) =>
              onChange({
                versionNumber: event.target.value.replace(/[^\d.]/g, ""),
              })
            }
            className="h-9 w-full rounded-[6px] border border-sz-n-300 bg-white px-3 tabular-nums outline-none focus:border-sz-accent-500"
          />
        </div>
      ) : (
        <p className="text-[14px] tabular-nums text-sz-n-900">
          v{TERMS_FIRST_VERSION}
        </p>
      )}
      {error && <p className={ERROR_CLASS}>{error}</p>}

      {isRevision && (
        <label className="mt-4 flex cursor-pointer items-center gap-2 text-[14px] leading-[22px] text-sz-n-900">
          <input
            type="checkbox"
            checked={draft.isUnfavorable}
            onChange={(event) => handleUnfavorable(event.target.checked)}
            className="size-4 cursor-pointer accent-sz-accent-500"
          />
          이용자에게 불리한 변경 ({TERMS_UNFAVORABLE_NOTICE_DAYS}일 전 고지)
        </label>
      )}

      <p className={LABEL_CLASS}>시행일</p>
      <EffectiveDatePicker
        value={draft.effectiveDate}
        minDate={earliestEffectiveDate(versions, draft.isUnfavorable)}
        onChange={(effectiveDate) => onChange({ effectiveDate })}
      />
      {dateIssue && (
        <p className={ERROR_CLASS}>
          {dateIssue.text}
          {dateIssue.fixLabel && (
            <button
              type="button"
              onClick={onFixDate}
              className="ml-2 cursor-pointer font-semibold text-sz-accent-600 hover:underline"
            >
              {dateIssue.fixLabel}
            </button>
          )}
        </p>
      )}

      {hasReason && (
        <>
          <FieldLabel
            htmlFor="terms-reason"
            note={`${draft.revisionReason.length} / ${TERMS_REASON_MAX}`}
          >
            개정 사유
          </FieldLabel>
          <textarea
            id="terms-reason"
            disabled={!canWriteReason}
            placeholder={canWriteReason ? undefined : "준비 중"}
            value={draft.revisionReason}
            maxLength={TERMS_REASON_MAX}
            onChange={(event) =>
              onChange({ revisionReason: event.target.value })
            }
            className="block min-h-[88px] w-full resize-none rounded-[6px] border border-sz-n-300 bg-white px-2.5 py-2 text-[14px] leading-[22px] text-sz-n-900 outline-none placeholder:text-sz-n-500 focus:border-sz-accent-500 disabled:cursor-not-allowed disabled:bg-sz-n-100"
          />
        </>
      )}
    </div>
  );
}

function FieldLabel(props: {
  htmlFor: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <label htmlFor={props.htmlFor} className={LABEL_CLASS}>
      {props.children}
      {props.note && (
        <span className="ml-auto text-[12px] font-normal tabular-nums text-sz-n-600">
          {props.note}
        </span>
      )}
    </label>
  );
}
