import DateTimeInputs from "@/features/contract/components/shared/DateTimeInputs";
import { nowText } from "@/features/contract/utils/datetime";
import type {
  SignDraft,
  SignDrafts,
} from "@/features/contract/utils/signature";

/** 시안 `.sg0` — 모두싸인에서 서명한 사람에 체크하고 서명한 시각을 적는다 */
export default function SignatureFields(props: {
  names: Record<keyof SignDrafts, string>;
  drafts: SignDrafts;
  onChange: (drafts: SignDrafts) => void;
  disabled?: boolean;
  error: string | null;
}) {
  const { names, drafts, onChange, disabled, error } = props;

  return (
    <>
      {(["brand", "creator"] as const).map((party) => {
        const draft = drafts[party];
        const update = (next: Partial<SignDraft>) =>
          onChange({ ...drafts, [party]: { ...draft, ...next } });
        return (
          <div
            key={party}
            className="grid grid-cols-[minmax(0,1fr)_116px_76px] items-center gap-2 py-[5px] text-[13px] text-sz-n-900"
          >
            <label className="flex min-w-0 cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={draft.isSigned}
                disabled={disabled}
                onChange={({ target }) =>
                  // 날짜는 대개 오늘이라 채워 두고 시각은 모두싸인에서 보고 적게 비운다
                  update({
                    isSigned: target.checked,
                    text: target.checked
                      ? { date: nowText().date, time: "" }
                      : { date: "", time: "" },
                  })
                }
                className="size-4 shrink-0 cursor-pointer accent-sz-accent-500"
              />
              <span className="truncate" title={names[party]}>
                {names[party]}
              </span>
            </label>
            <DateTimeInputs
              label={`${names[party]} 서명`}
              value={draft.text}
              disabled={disabled || !draft.isSigned}
              onChange={(text) => update({ text })}
            />
          </div>
        );
      })}
      {error && (
        <p role="alert" className="mt-1.5 text-[12px] text-sz-danger-text">
          {error}
        </p>
      )}
    </>
  );
}
