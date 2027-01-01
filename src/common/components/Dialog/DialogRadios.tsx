export interface DialogRadioOption<T extends string> {
  value: T;
  label: string;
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
            className="flex h-[34px] cursor-pointer items-center gap-2 text-[14px] text-sz-n-900"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="size-4 accent-sz-accent-600"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
