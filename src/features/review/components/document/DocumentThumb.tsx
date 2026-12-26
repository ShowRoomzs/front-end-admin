import PdfPageCanvas from "@/features/review/components/document/PdfPageCanvas";
import { usePdf } from "@/features/review/components/document/usePdf";
import type { ReviewDocument } from "@/features/review/types";
import { isPdf } from "@/features/review/utils/documentKind";
import { useState } from "react";
import type { Ref } from "react";

const FRAME_CLASS =
  "flex h-[132px] items-center justify-center overflow-hidden rounded-[6px] border";

/** 시안 `.th0` — 제출 서류 한 장. 누르면 오른쪽 자리에서 크게 본다 */
export default function DocumentThumb(props: {
  document: ReviewDocument;
  onOpen: () => void;
  ref?: Ref<HTMLButtonElement>;
}) {
  const { document, onOpen, ref } = props;
  return (
    <button
      ref={ref}
      type="button"
      onClick={onOpen}
      className="group block w-full rounded-[6px] text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-sz-accent-500"
    >
      <span
        className={`${FRAME_CLASS} border-sz-n-300 bg-white group-hover:border-sz-accent-500`}
      >
        {isPdf(document) ? (
          <PdfThumb url={document.url} />
        ) : (
          <ImageThumb url={document.url} />
        )}
      </span>
      <ThumbCaption name={document.label} note="크게 보기" />
    </button>
  );
}

/** 제출하지 않아도 되는 서류 자리 — 빠뜨린 것과 구분한다 */
export function DocumentMissing(props: { name: string; note?: string }) {
  const { name, note } = props;
  return (
    <div>
      <span
        className={`${FRAME_CLASS} border-dashed border-sz-n-300 bg-sz-n-50 text-[13px] text-sz-n-600`}
      >
        제출 안 함
      </span>
      <ThumbCaption name={name} note={note} />
    </div>
  );
}

function ThumbCaption(props: { name: string; note?: string }) {
  return (
    <span className="mt-[7px] flex justify-between gap-2 text-[12px] text-sz-n-900">
      <span className="truncate">{props.name}</span>
      {props.note && (
        <span className="shrink-0 text-sz-n-600">{props.note}</span>
      )}
    </span>
  );
}

function ThumbFallback({ children }: { children: string }) {
  return <span className="text-[12px] text-sz-n-600">{children}</span>;
}

function ImageThumb({ url }: { url: string }) {
  const [isFailed, setIsFailed] = useState(false);
  if (isFailed) {
    return <ThumbFallback>미리보기 없음</ThumbFallback>;
  }
  return (
    <img
      src={url}
      alt=""
      onError={() => setIsFailed(true)}
      className="h-full w-full object-cover object-top"
    />
  );
}

function PdfThumb({ url }: { url: string }) {
  const { data, isError } = usePdf(url, true);
  if (!data) {
    return <ThumbFallback>{isError ? "PDF" : "불러오는 중"}</ThumbFallback>;
  }
  return (
    <PdfPageCanvas
      pdf={data.pdf}
      pageNumber={1}
      pixelWidth={480}
      className="w-full self-start"
    />
  );
}
