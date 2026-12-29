import {
  DialogLabel,
  DialogSelect,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";

/** 창 안의 필수 셀렉트 — 이름표와 「선택」 줄을 함께 그린다 */
export function SelectField<C extends string>(props: {
  id: string;
  label: string;
  value: C | "";
  options: Array<{ code: C; label: string }>;
  onChange: (value: C | "") => void;
}) {
  const { id, label, value, options, onChange } = props;
  return (
    <div>
      <DialogLabel htmlFor={id} required>
        {label}
      </DialogLabel>
      <DialogSelect
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as C | "")}
      >
        <option value="">선택</option>
        {options.map((option) => (
          <option key={option.code} value={option.code}>
            {option.label}
          </option>
        ))}
      </DialogSelect>
    </div>
  );
}

export function TextField(props: {
  id: string;
  label: string;
  value: string;
  maxLength: number;
  onChange: (value: string) => void;
  placeholder?: string;
  isOptional?: boolean;
}) {
  const {
    id,
    label,
    value,
    maxLength,
    onChange,
    placeholder,
    isOptional = false,
  } = props;
  return (
    <>
      <DialogLabel
        htmlFor={id}
        required={!isOptional}
        note={isOptional ? "(선택)" : undefined}
      >
        {label}
      </DialogLabel>
      <DialogTextarea
        id={id}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={onChange}
      />
    </>
  );
}
