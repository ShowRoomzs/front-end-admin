import { LineGroup, LineRow } from "@/common/components/Panel/LineList";
import { SideList } from "@/common/components/Panel/SideList";
import { FOCUS_RING_INSET } from "@/common/components/Panel/panelStyle";
import toast from "@/common/lib/toast";
import { formatDateOnly } from "@/common/utils/formatDate";
import {
  useReorderFaqs,
  type FaqGroup,
} from "@/features/faq/hooks/useFaqQueries";
import { cn } from "@/lib/utils";
import { useState } from "react";
import type { DragEvent } from "react";

interface DragState {
  category: string;
  from: number;
  /** 놓일 자리 — 이 번째 줄 앞 */
  to: number;
}

/** 시안 08 왼쪽 — 분류별 질문. 손잡이를 끌거나 손잡이에서 ↑ ↓로 같은 분류 안의 순서를 바꾼다 */
export default function FaqList(props: {
  groups: Array<FaqGroup>;
  keyword: string;
  selectedId: number | null;
  onSelect: (faqId: number) => void;
}) {
  const { groups, keyword, selectedId, onSelect } = props;
  const [drag, setDrag] = useState<DragState | null>(null);
  const { mutate: reorder } = useReorderFaqs();

  const move = (group: FaqGroup, from: number, to: number) => {
    const ids = group.faqs.map((faq) => faq.id);
    if (to < 0 || to >= ids.length || to === from) return;
    ids.splice(to, 0, ...ids.splice(from, 1));
    reorder(ids, {
      onSuccess: () => toast.success("순서를 바꿨습니다."),
      onError: () =>
        toast.error("순서를 바꾸지 못했습니다.", {
          description: "원래 순서로 되돌렸습니다.",
        }),
    });
  };

  const handleDragOver = (
    event: DragEvent<HTMLDivElement>,
    group: FaqGroup,
    index: number
  ) => {
    if (drag?.category !== group.category) return;
    event.preventDefault();
    const box = event.currentTarget.getBoundingClientRect();
    const to = event.clientY < box.top + box.height / 2 ? index : index + 1;
    if (to !== drag.to) setDrag({ ...drag, to });
  };

  const handleDrop = (event: DragEvent, group: FaqGroup) => {
    if (!drag) return;
    event.preventDefault();
    move(group, drag.from, drag.to > drag.from ? drag.to - 1 : drag.to);
    setDrag(null);
  };

  return (
    <SideList scrollKey={keyword}>
      {groups.map((group) => {
        const isDragging = drag?.category === group.category;
        return (
          <LineGroup
            key={group.category}
            title={group.name}
            count={group.faqs.length}
          >
            {group.faqs.length === 0 && (
              <p className="px-5 pb-3 pt-1 text-[13px] leading-5 text-sz-n-600">
                등록된 FAQ가 없습니다
              </p>
            )}
            {group.faqs
              .map((faq, index) => (
                <div
                  key={faq.id}
                  data-faq-row
                  className={cn(
                    "relative",
                    isDragging && drag.from === index && "opacity-40"
                  )}
                  onDragOver={(event) => handleDragOver(event, group, index)}
                  onDrop={(event) => handleDrop(event, group)}
                >
                  <LineRow
                    title={faq.question}
                    date={formatDateOnly(faq.modifiedAt)}
                    isOn={faq.id === selectedId}
                    onSelect={() => onSelect(faq.id)}
                    // 검색 결과에는 빠진 줄이 있어 순서를 바꾸지 못한다
                    handle={
                      keyword ? (
                        <span className="w-[34px] shrink-0" />
                      ) : (
                        <DragHandle
                          question={faq.question}
                          onStart={() =>
                            setDrag({
                              category: group.category,
                              from: index,
                              to: index,
                            })
                          }
                          onEnd={() => setDrag(null)}
                          onMove={(step) => move(group, index, index + step)}
                        />
                      )
                    }
                  />
                </div>
              ))
              .flatMap((row, index) => [
                isDragging && drag.to === index && (
                  <DropLine key={`line-${index}`} />
                ),
                row,
              ])}
            {isDragging && drag.to === group.faqs.length && <DropLine />}
          </LineGroup>
        );
      })}
    </SideList>
  );
}

/** 놓일 자리의 파란 선 — 줄을 밀지 않는다 */
function DropLine() {
  return (
    <div
      aria-hidden
      className="pointer-events-none relative z-10 -my-px h-0.5 bg-sz-accent-500"
    />
  );
}

function DragHandle(props: {
  question: string;
  onStart: () => void;
  onEnd: () => void;
  onMove: (step: 1 | -1) => void;
}) {
  const { question, onStart, onEnd, onMove } = props;
  return (
    <button
      type="button"
      draggable
      title="끌거나 ↑ ↓ 키로 순서를 바꿉니다"
      aria-label={`${question} 순서 바꾸기`}
      className={`ml-1.5 grid h-8 w-7 shrink-0 cursor-grab place-items-center rounded-[4px] text-sz-n-400 hover:text-sz-n-700 active:cursor-grabbing ${FOCUS_RING_INSET}`}
      onDragStart={(event) => {
        const row = event.currentTarget.closest("[data-faq-row]");
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", "");
        if (row) event.dataTransfer.setDragImage(row, 20, 21);
        onStart();
      }}
      onDragEnd={onEnd}
      onKeyDown={(event) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        event.stopPropagation();
        onMove(event.key === "ArrowDown" ? 1 : -1);
      }}
    >
      <svg
        viewBox="0 0 10 16"
        className="h-4 w-2.5"
        fill="currentColor"
        aria-hidden
      >
        {[2, 8, 14].flatMap((y) =>
          [2, 8].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" />)
        )}
      </svg>
    </button>
  );
}
