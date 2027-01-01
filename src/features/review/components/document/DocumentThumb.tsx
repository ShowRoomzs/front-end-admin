import PdfPageCanvas from "@/features/review/components/document/PdfPageCanvas";
import { usePdf } from "@/features/review/components/document/usePdf";
import type { ReviewDocument } from "@/features/review/types";
import { isPdf } from "@/features/review/utils/documentKind";
import { useState } from "react";
import type { Ref } from "react";

const FRAME_CLASS =
  "flex h-[118px] items-center justify-center overflow-hidden rounded-[6px] border";

/** 시안 `.th0` — 제출 서류 한 장. 누르면 그 자리에서 크게 본다 */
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
      className="group block w-full cursor-pointer rounded-[6px] text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-sz-accent-500"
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
      <ThumbCaption name={document.label} />
    </button>
  );
}

/** 제출하지 않아도 되는 서류 자리 — 빠뜨린 것과 구분한다 */
export function DocumentMissing({ name }: { name: string }) {
  return (
    <div
      className={`${FRAME_CLASS} flex-col gap-1 border-dashed border-sz-n-300 bg-sz-n-50 text-[13px] text-sz-n-600`}
    >
      <b className="text-[11px] font-semibold text-sz-n-900">{name}</b>
      제출 안 함
    </div>
  );
}

function ThumbCaption({ name }: { name: string }) {
  return (
    <span className="mt-[7px] block truncate text-[12px] text-sz-n-900">
      {name}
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
