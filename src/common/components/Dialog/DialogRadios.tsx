import { cn } from "@/lib/utils";

export interface DialogRadioOption<T extends string> {
  value: T;
  label: string;
  /** 서버가 아직 받지 않는 값 — 「준비 중」을 붙이고 고를 수 없다 */
  isUnavailable?: boolean;
}

/** 시안 `.mrd` — 창 안의 사유 고르기(줄 34px). 이름은 `DialogLabel` 대신 `legend`로 적는다 */
export function DialogRadios<T extends string>(props: {
  name: string;
  label: string;
  value: T | "";
  options: Array<DialogRadioOption<T>>;
  onChange: (value: T) => void;
}) {
  const { name, label, value, options, onChange } = props;
  return (
    <fieldset>
      <legend className="mb-1 text-[12px] font-medium leading-5 text-sz-n-600">
        {label}
        <span className="ml-0.5 text-sz-danger-text">*</span>
      </legend>
      <div className="grid gap-0.5">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex h-[34px] items-center gap-2 text-[14px]",
              option.isUnavailable
                ? "cursor-not-allowed text-sz-n-500"
                : "cursor-pointer text-sz-n-900"
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              disabled={option.isUnavailable}
              onChange={() => onChange(option.value)}
              className="size-4 accent-sz-accent-600"
            />
            {option.label}
            {option.isUnavailable && (
              <span className="text-[12px]">준비 중</span>
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
