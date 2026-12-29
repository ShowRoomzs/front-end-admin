import type { ReactNode } from "react";

/** 시안 `.ck2` — 창 안의 확인 체크 한 줄 */
export default function ConfirmCheck(props: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-[13px] leading-5 text-sz-n-900">
      <input
        type="checkbox"
        checked={props.checked}
        onChange={(event) => props.onChange(event.target.checked)}
        className="size-4 shrink-0 cursor-pointer accent-sz-accent-500"
      />
      {props.children}
    </label>
  );
}
