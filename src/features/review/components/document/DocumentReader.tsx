import DocumentCanvas from "@/features/review/components/document/DocumentCanvas";
import DocumentTabs from "@/features/review/components/document/DocumentTabs";
import {
  ReviewFields,
  ReviewSection,
  type ReviewField,
} from "@/features/review/components/ReviewParts";
import type { ReviewDocument } from "@/features/review/types";

/**
 * 서류 크게 보기(시안 02 D1) — 새 창 없이 신청 내용 자리에서 바뀐다.
 * 옆에는 그 서류와 비교할 신청 내용만 둔다.
 */
export default function DocumentReader(props: {
  documents: Array<ReviewDocument>;
  index: number;
  onIndexChange: (index: number) => void;
  /** 서류 key → 비교할 신청 내용 */
  compareFields: Record<string, Array<ReviewField>>;
  onClose: () => void;
  isPaused: boolean;
}) {
  const { documents, index, onIndexChange, compareFields, onClose, isPaused } =
    props;
  const document = documents[index];

  return (
    <>
      <div className="flex h-11 shrink-0 items-center gap-1.5 border-b border-sz-n-200 pr-4 pl-3 text-[13px]">
        <button
          type="button"
          onClick={onClose}
          className="h-[30px] shrink-0 rounded-[6px] px-2.5 whitespace-nowrap text-sz-n-700 outline-none hover:bg-sz-n-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sz-accent-500"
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
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)_auto] @[640px]:grid-cols-[minmax(0,1fr)_280px] @[720px]:grid-cols-[minmax(0,1fr)_330px] @[640px]:grid-rows-[minmax(0,1fr)]">
        {/* 다른 서류로 넘어가면 처음 크기로 */}
        <DocumentCanvas key={document.key} document={document} />
        <div className="max-h-40 overflow-y-auto border-t border-sz-n-200 px-5 py-3 @[640px]:max-h-none @[640px]:border-t-0 @[640px]:border-l">
          <ReviewSection title="서류와 비교할 신청 내용">
            <ReviewFields
              fields={compareFields[document.key] ?? []}
              labelWidth={96}
              strong
            />
          </ReviewSection>
        </div>
      </div>
    </>
  );
}
