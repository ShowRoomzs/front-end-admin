import { ActiveKey } from "@/features/contract/components/detail/paperStyle";
import { cn } from "@/lib/utils";
import { useContext } from "react";
import type { ReactNode } from "react";

/** 계약에서 정한 값 — 진한 글씨. 기준을 넘으면 노란 바탕, 오른쪽에서 눌러 찾아왔으면 파란 테두리 */
export function Value(props: {
  jump?: string;
  isOver?: boolean;
  /** 찾아갈 자리일 뿐 정한 값이 아니다 — 글씨를 진하게 하지 않는다 */
  isPlain?: boolean;
  children: ReactNode;
}) {
  const { jump, isOver = false, isPlain = false, children } = props;
  const isActive = useContext(ActiveKey) === jump && !!jump;
  return (
    <span
      data-jump={jump}
      className={cn(
        "-mx-0.5 rounded-[3px] px-0.5 py-px",
        !isPlain && "font-semibold text-sz-n-900",
        isOver && "bg-sz-warning-bg",
        isActive && "outline-2 outline-offset-1 outline-sz-accent-500"
      )}
    >
      {children}
    </span>
  );
}

/** 조 하나 — 제목과 본문 */
export function Article(props: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5">
      <h3 className="mb-1.5 text-[13.5px] font-semibold text-sz-n-900">
        {props.title}
      </h3>
      {props.children}
    </section>
  );
}
