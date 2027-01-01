import { FOCUS_RING_INSET } from "@/common/components/Panel/panelStyle";
import { READ_REASON_LABEL } from "@/features/thread/constants/params";
import type { ThreadViewReason } from "@/features/thread/types";

/** 스레드 열람 사유 — 고르면 바로 열리고 본 기록이 남는다 */
export default function ReasonList(props: {
  reasons: Array<ThreadViewReason>;
  isPending: boolean;
  onPick: (reason: ThreadViewReason) => void;
}) {
  const { reasons, isPending, onPick } = props;
  return (
    <>
      <ul>
        {reasons.map((reason) => (
          <li key={reason}>
            <button
              type="button"
              disabled={isPending}
              onClick={() => onPick(reason)}
              className={`flex h-12 w-full cursor-pointer items-center justify-between text-left text-[14px] text-sz-n-900 hover:bg-sz-n-50 ${FOCUS_RING_INSET}`}
            >
              {READ_REASON_LABEL[reason]}
              <span aria-hidden className="pr-1 text-sz-n-500">
                ›
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-1 break-keep border-t border-sz-n-200 pt-3 text-[13px] leading-5 text-sz-n-600">
        고르면 스레드가 열리고, 본 사람과 시각, 사유가 기록됩니다.
      </p>
    </>
  );
}
