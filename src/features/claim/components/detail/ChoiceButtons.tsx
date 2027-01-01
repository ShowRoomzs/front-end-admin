import { cn } from "@/lib/utils";

const CHOICE =
  "h-10 rounded-[6px] border text-[13px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-sz-accent-500 disabled:cursor-not-allowed disabled:border-sz-n-200 disabled:bg-sz-n-100 disabled:text-sz-n-500";

/** 시안 `.jsg` — 둘 중 하나를 고르는 나란한 버튼 */
export function ChoiceButtons<T extends string>(props: {
  value: T | null;
  /** `isPending` — 아직 열지 않은 것. 「준비 중」을 붙이고 누를 수 없다 */
  options: Array<{ value: T; label: string; isPending?: boolean }>;
  disabled?: boolean;
  onChange: (value: T) => void;
}) {
  const { value, options, disabled, onChange } = props;
  return (
    <div className="mb-1 grid grid-cols-2 gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          disabled={disabled || option.isPending}
          title={option.isPending ? "준비 중" : undefined}
          onClick={() => onChange(option.value)}
          className={cn(
            CHOICE,
            value === option.value
              ? "cursor-pointer border-sz-accent-600 bg-sz-accent-50 text-sz-accent-600"
              : "cursor-pointer border-sz-n-300 bg-white enabled:hover:border-sz-n-400 enabled:hover:bg-sz-n-50"
          )}
        >
          {option.label}
          {option.isPending && " · 준비 중"}
        </button>
      ))}
    </div>
  );
}
