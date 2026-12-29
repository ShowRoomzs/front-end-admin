import { FOCUS_RING_INSET } from "@/common/components/Panel/panelStyle";
import DocumentCanvas from "@/features/review/components/document/DocumentCanvas";
import DocumentTabs from "@/features/review/components/document/DocumentTabs";
import type { ReviewDocument } from "@/features/review/types";

/** 서류 크게 보기(시안 02 D1) — 새 창 없이 가운데 칸에서 바뀐다. 오른쪽 칸에는 비교할 신청 내용만 남긴다 */
export default function DocumentReader(props: {
  documents: Array<ReviewDocument>;
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  isPaused: boolean;
}) {
  const { documents, index, onIndexChange, onClose, isPaused } = props;
  const document = documents[index];

  return (
    <>
      <div className="flex h-11 shrink-0 items-center gap-1.5 border-b border-sz-n-200 pl-3 pr-4 text-[13px]">
        <button
          type="button"
          onClick={onClose}
          className={`h-[30px] shrink-0 cursor-pointer whitespace-nowrap rounded-[6px] px-2.5 text-sz-n-700 hover:bg-sz-n-100 ${FOCUS_RING_INSET}`}
        >
          ‹ 신청 내용
        </button>
        <span className="mx-1 h-5 w-px shrink-0 bg-sz-n-200" />
        <DocumentTabs
          documents={documents}
          index={index}
          onChange={onIndexChange}
          isPaused={isPaused}
          focusOnMount
        />
      </div>
      {/* 다른 서류로 넘어가면 처음 크기로 */}
      <DocumentCanvas key={document.key} document={document} />
    </>
  );
}
