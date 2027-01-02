import { useFormatDue } from "@/common/hooks/useDue";
import type { DueInfo, DueTone, DueUnit } from "@/common/utils/dueText";
import { cn } from "@/lib/utils";

const TONE_CLASS: Record<DueTone, string | undefined> = {
  normal: undefined,
  near: "font-semibold text-sz-warning-text",
  over: "font-semibold text-sz-danger-text",
};

/** 이미 계산한 기한을 그린다 */
export function DueLabel(props: { due: DueInfo; className?: string }) {
  const { due, className } = props;
  return (
    <span className={cn("tabular-nums", className, TONE_CLASS[due.tone])}>
      {due.text}
    </span>
  );
}

/**
 * 기한 글자(DS 7장) — 「09.23까지」 · 노랑 「오늘까지」 · 빨강 「2일 지남」.
 * 상세의 기한 칸은 `isFull`로 「09.21까지 · 2일 지남」처럼 날짜를 함께 적는다. 기한이 없으면 아무것도 그리지 않는다.
 */
export function DueText(props: {
  dueAt: string | null | undefined;
  /** 영업일로 정한 기한이면 `business` — 「2영업일 지남」 */
  unit?: DueUnit;
  isFull?: boolean;
  /** 운영자가 처리할 일이라 기한이 남아 있어도 노랑으로 */
  isMyTask?: boolean;
  /** 가까운 기한도 노랑을 넣지 않는다 — 지난 것만 빨강 */
  isPlain?: boolean;
  className?: string;
}) {
  const { dueAt, unit, isFull = false, isMyTask, isPlain, className } = props;
  const formatDue = useFormatDue();
  if (!dueAt) return null;
  const formatted = formatDue(dueAt, unit);
  const leftTone = isPlain ? "normal" : isMyTask ? "near" : formatted.tone;
  const due: DueInfo = {
    ...formatted,
    tone: formatted.tone === "over" ? "over" : leftTone,
  };
  return (
    <>
      {isFull && due.tone === "over" && `${due.date}까지 · `}
      <DueLabel due={due} className={className} />
    </>
  );
}
