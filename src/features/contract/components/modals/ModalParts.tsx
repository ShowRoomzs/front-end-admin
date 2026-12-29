import { NOTICE_DANGER_CLASS } from "@/common/constants/dsStyle";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/** 시안 `.mwarn` — 모달 경고(기본 위험색) · `info` 변형 */
/**
 * 시안 `.mwarn` — 안내(i)도 경고(!)와 같은 위험색 박스다(시안 C3·C4의 「i」 문단이 `.info` 없이 쓰였다).
 * 아이콘만 바뀐다. 크기 · 여백 · 글자는 `.notice`(세 앱 합의 11-21).
 */
export function ModalWarn(props: { children: ReactNode; icon?: "info" }) {
  const { children, icon } = props;
  return (
    <div className={cn(NOTICE_DANGER_CLASS, "mt-4 flex gap-2")}>
      <span>{icon === "info" ? "i" : "!"}</span>
      <span>{children}</span>
    </div>
  );
}

/** 시안 `.mlabel` */
export function MLabel(props: {
  children: ReactNode;
  required?: boolean;
  first?: boolean;
}) {
  const { children, required, first } = props;
  return (
    <label
      className={cn(
        "mb-1 block text-[12px] font-medium text-sz-n-600",
        first ? "mt-0" : "mt-4"
      )}
    >
      {children}
      {required && <span className="ml-0.5 text-sz-danger-text">*</span>}
    </label>
  );
}

export const MODAL_SELECT_CLASS =
  "h-8 w-full cursor-pointer appearance-none rounded-[6px] border border-sz-n-300 bg-white py-0 pl-2.5 pr-8 text-[13px] text-sz-n-900 outline-none focus:border-sz-accent-500 focus:ring-[3px] focus:ring-sz-accent-50";
