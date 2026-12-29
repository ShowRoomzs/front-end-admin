import {
  normalizeDate,
  normalizeTime,
  type DateTimeText,
} from "@/features/contract/utils/datetime";

const INPUT =
  "h-[34px] w-full rounded-[6px] border border-sz-n-300 bg-white px-2.5 text-[13px] tabular-nums text-sz-n-900 outline-none placeholder:text-sz-n-400 enabled:hover:border-sz-n-400 focus:border-sz-accent-500 disabled:bg-sz-n-100 disabled:text-sz-n-500";

/**
 * 날짜 칸 + 시각 칸(시안 `.sg0` · `.t2`) — 모두싸인에서 본 값을 그대로 옮겨 적는다.
 * 「20260814」 「905」처럼 적어도 칸을 벗어나면 「2026.08.14」 「09:05」로 맞춘다. 두 칸을 나란히 돌려주므로 감싸는 쪽이 폭을 정한다.
 */
export default function DateTimeInputs(props: {
  /** 첫 칸 — 이름표의 `htmlFor`와 잇는다 */
  id?: string;
  /** 「보낸 시각」 */
  label: string;
  value: DateTimeText;
  onChange: (value: DateTimeText) => void;
  disabled?: boolean;
}) {
  const { id, label, value, onChange, disabled } = props;
  return (
    <>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        aria-label={`${label} 날짜`}
        placeholder={disabled ? undefined : "2026.08.14"}
        maxLength={10}
        disabled={disabled}
        value={value.date}
        onChange={(event) => onChange({ ...value, date: event.target.value })}
        onBlur={() => onChange({ ...value, date: normalizeDate(value.date) })}
        className={INPUT}
      />
      <input
        type="text"
        inputMode="numeric"
        aria-label={`${label} 시각`}
        placeholder={disabled ? undefined : "10:05"}
        maxLength={5}
        disabled={disabled}
        value={value.time}
        onChange={(event) => onChange({ ...value, time: event.target.value })}
        onBlur={() => onChange({ ...value, time: normalizeTime(value.time) })}
        className={INPUT}
      />
    </>
  );
}
