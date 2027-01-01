import { DueLabel } from "@/common/components/Panel/DueText";
import { useFormatDue } from "@/common/hooks/useDue";
import type { OngoingItem } from "@/features/thread/types";
import { formatKstMonthDay } from "@/features/thread/utils/format";
import { Fragment } from "react";

/** 운영자가 할 일이 아닌 단계 — 기한이 가까워도 노랑을 넣지 않는다 */
const MEMBER_STAGES: ReadonlyArray<string> = [
  "SIGNING",
  "SELLING",
  "POST_HIDDEN",
];

/** 「소연 쇼룸 · 판매 중 · 08.19까지」 */
export function WorkNote({ item }: { item: OngoingItem }) {
  const formatDue = useFormatDue();
  const { counterpart, stage, stageLabel, dueAt, payDate, note } = item;
  const label = stageLabel ?? (stage === "WITHDRAWAL" ? "승인 대기" : null);
  const due = dueAt && !note ? formatDue(dueAt) : null;
  const isQuiet = due?.tone === "near" && MEMBER_STAGES.includes(stage);
  // 중단 예정과 지급 예정은 기한이 아니라 그 일이 일어나는 날이다
  const date =
    due && stage === "SUSPENSION_SCHEDULED"
      ? due.date
      : !due && payDate && formatKstMonthDay(payDate);
  return [
    counterpart,
    label,
    note ||
      date ||
      (due && <DueLabel due={isQuiet ? { ...due, tone: "normal" } : due} />),
  ]
    .filter(Boolean)
    .map((part, index) => (
      <Fragment key={index}>
        {index > 0 && " · "}
        {part}
      </Fragment>
    ));
}
