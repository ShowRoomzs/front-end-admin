import PdfPageCanvas from "@/features/review/components/document/PdfPageCanvas";
import { usePdf } from "@/features/review/components/document/usePdf";
import {
  REVIEW_BTN_SM,
  REVIEW_LINK,
} from "@/features/review/constants/style";
import type { ReviewDocument } from "@/features/review/types";
import { isPdf } from "@/features/review/utils/documentKind";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";

/*
  서류 한 장을 확대 · 끌기 · 돌리기로 본다(시안 02 D1 `.zm` + `.zb`).
  100% = 칸에 맞춘 크기. 사진은 원래 크기보다 키우지 않는다.
*/
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4;
const BUTTON_STEP = 1.25;
const WHEEL_STEP = 1.1;
/** 칸 가장자리 여백(양쪽 합) */
const MARGIN = 40;
/** PDF 장 사이 */
const PAGE_GAP = 12;
/** 끌어도 서류가 칸 밖으로 완전히 사라지지 않게 남기는 폭 */
const KEEP_VISIBLE = 80;

interface Size {
  width: number;
  height: number;
}

interface View {
  zoom: number;
  x: number;
  y: number;
  angle: number;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/** 여러 장을 세로로 이은 크기 */
function stackSize(pages: Array<Size>): Size {
  return {
    width: Math.max(...pages.map((page) => page.width)),
    height:
      pages.reduce((sum, page) => sum + page.height, 0) +
      PAGE_GAP * (pages.length - 1),
  };
}

function isSideways(angle: number) {
  return angle % 180 !== 0;
}

/** 돌린 뒤 화면에서 차지하는 크기 */
function footprint(size: Size, view: Pick<View, "zoom" | "angle">): Size {
  const [width, height] = isSideways(view.angle)
    ? [size.height, size.width]
    : [size.width, size.height];
  return { width: width * view.zoom, height: height * view.zoom };
}

/** 칸에 맞춘 처음 모습. 여러 장은 첫 장이 칸에 맞고 첫 장부터 보인다 */
function homeView(pages: Array<Size>, box: Size, angle: number): View {
  const first = footprint(pages[0], { zoom: 1, angle });
  const zoom = Math.min(
    1,
    (box.width - MARGIN) / first.width,
    (box.height - MARGIN) / first.height
  );
  const boxLength = isSideways(angle) ? box.width : box.height;
  const overflow = stackSize(pages).height * zoom - boxLength + MARGIN;
  const shift = pages.length > 1 ? Math.max(0, overflow) / 2 : 0;
  // 돌리면 첫 장이 놓인 쪽도 함께 돈다(오른쪽 90°면 오른쪽 끝)
  const radian = (angle * Math.PI) / 180;
  return {
    zoom,
    angle,
    x: -Math.round(Math.sin(radian)) * shift,
    y: Math.round(Math.cos(radian)) * shift,
  };
}

function keepVisible(view: View, pages: Array<Size>, box: Size): View {
  const size = footprint(stackSize(pages), view);
  const maxX = Math.max(0, (size.width + box.width) / 2 - KEEP_VISIBLE);
  const maxY = Math.max(0, (size.height + box.height) / 2 - KEEP_VISIBLE);
  return {
    ...view,
    x: clamp(view.x, -maxX, maxX),
    y: clamp(view.y, -maxY, maxY),
  };
}

export default function DocumentCanvas({
  document,
}: {
  document: ReviewDocument;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Size | null>(null);
  const [imageSize, setImageSize] = useState<Size | null>(null);
  const [isImageFailed, setIsImageFailed] = useState(false);
  /** null이면 처음 모습 — 창 크기가 바뀌면 다시 맞춘다 */
  const [moved, setMoved] = useState<View | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ x: number; y: number } | null>(null);

  const isPdfFile = isPdf(document);
  const { data: pdfData, isError: isPdfFailed } = usePdf(
    document.url,
    isPdfFile
  );

  useEffect(() => {
    const element = boxRef.current;
    if (!element) {
      return;
    }
    const observer = new ResizeObserver(() =>
      setBox({ width: element.clientWidth, height: element.clientHeight })
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const natural = isPdfFile ? pdfData?.sizes : imageSize && [imageSize];
  let pages: Array<Size> | null = null;
  if (natural && box) {
    const fit = Math.min(
      (box.width - MARGIN) / natural[0].width,
      (box.height - MARGIN) / natural[0].height,
      isPdfFile ? Infinity : 1
    );
    pages = natural.map((page) => ({
      width: page.width * fit,
      height: page.height * fit,
    }));
  }

  const home = pages && box ? homeView(pages, box, 0) : null;
  const view = moved ?? home;

  const change = (update: (current: View) => View) => {
    if (!pages || !box || !home) {
      return;
    }
    const [currentPages, currentBox] = [pages, box];
    setMoved((current) =>
      keepVisible(update(current ?? home), currentPages, currentBox)
    );
  };

  /** (atX, atY)는 칸 가운데에서 잰 자리 — 그 자리가 움직이지 않게 확대한다 */
  const zoomBy = (factor: number, atX = 0, atY = 0) =>
    change((current) => {
      const zoom = clamp(current.zoom * factor, MIN_ZOOM, MAX_ZOOM);
      const ratio = zoom / current.zoom;
      return {
        ...current,
        zoom,
        x: atX - (atX - current.x) * ratio,
        y: atY - (atY - current.y) * ratio,
      };
    });

  const rotate = (degrees: number) => {
    if (pages && box && view) {
      setMoved(homeView(pages, box, view.angle + degrees));
    }
  };

  const handleWheel = (event: WheelEvent) => {
    event.preventDefault();
    if (event.ctrlKey || event.metaKey) {
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      zoomBy(
        event.deltaY < 0 ? WHEEL_STEP : 1 / WHEEL_STEP,
        event.clientX - rect.left - rect.width / 2,
        event.clientY - rect.top - rect.height / 2
      );
      return;
    }
    change((current) => ({
      ...current,
      x: current.x - event.deltaX,
      y: current.y - event.deltaY,
    }));
  };
  // React의 onWheel은 passive라 브라우저 확대를 막지 못한다 — 직접 단다
  const wheelRef = useRef(handleWheel);
  useEffect(() => {
    wheelRef.current = handleWheel;
  });
  useEffect(() => {
    const element = boxRef.current;
    const listener = (event: WheelEvent) => wheelRef.current(event);
    element?.addEventListener("wheel", listener, { passive: false });
    return () => element?.removeEventListener("wheel", listener);
  }, []);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!view || event.button !== 0) {
      return;
    }
    dragRef.current = { x: event.clientX - view.x, y: event.clientY - view.y };
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
  };
  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = dragRef.current;
    if (start) {
      const { clientX, clientY } = event;
      change((current) => ({
        ...current,
        x: clientX - start.x,
        y: clientY - start.y,
      }));
    }
  };
  const handlePointerEnd = () => {
    dragRef.current = null;
    setIsDragging(false);
  };

  // 저장소가 읽기를 막아 직접 그리지 못하는 PDF는 브라우저 보기로 대신한다(확대 · 회전은 그 안의 버튼으로)
  if (isPdfFile && isPdfFailed) {
    return (
      <div className="flex min-h-0 flex-1 flex-col bg-sz-n-200">
        <iframe
          src={document.url}
          title={document.label}
          className="min-h-0 w-full flex-1 border-0"
        />
        <div className="flex h-12 shrink-0 items-center justify-end border-t border-sz-n-200 bg-white px-3.5">
          <OpenOriginal url={document.url} />
        </div>
      </div>
    );
  }

  const isFailed = !isPdfFile && isImageFailed;
  const stack = pages && stackSize(pages);

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-sz-n-200">
      <div
        ref={boxRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className={cn(
          "relative min-h-0 flex-1 touch-none overflow-hidden select-none",
          view && (isDragging ? "cursor-grabbing" : "cursor-grab")
        )}
      >
        {!view && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[13px] text-sz-n-600">
            {isFailed ? (
              <>
                <span>서류를 불러오지 못했습니다</span>
                <a
                  href={document.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={REVIEW_LINK}
                >
                  새 탭에서 열기
                </a>
              </>
            ) : (
              "불러오는 중"
            )}
          </div>
        )}
        <div
          className={cn(
            "absolute top-1/2 left-1/2 flex flex-col items-center",
            !view && "invisible"
          )}
          style={{
            width: stack?.width,
            gap: PAGE_GAP,
            transform: view
              ? `translate(-50%, -50%) translate(${view.x}px, ${view.y}px) scale(${view.zoom}) rotate(${view.angle}deg)`
              : undefined,
          }}
        >
          {!isPdfFile && !isImageFailed && (
            <img
              src={document.url}
              alt={document.label}
              draggable={false}
              onLoad={(event) =>
                setImageSize({
                  width: event.currentTarget.naturalWidth,
                  height: event.currentTarget.naturalHeight,
                })
              }
              onError={() => setIsImageFailed(true)}
              className="block max-w-none border border-sz-n-300 bg-white"
              style={pages ? pages[0] : undefined}
            />
          )}
          {pdfData &&
            pages?.map((page, index) => (
              <div
                key={index}
                className="shrink-0 border border-sz-n-300 bg-white"
                style={page}
              >
                <PdfPageCanvas
                  pdf={pdfData.pdf}
                  pageNumber={index + 1}
                  // 400%까지 키워도 글자가 읽히는 선명도. 장이 많으면 메모리를 아낀다
                  pixelWidth={pdfData.sizes.length > 6 ? 1200 : 1800}
                  className="block h-full w-full"
                />
              </div>
            ))}
        </div>
      </div>

      <div className="flex min-h-12 shrink-0 flex-wrap items-center gap-1.5 border-t border-sz-n-200 bg-white px-3.5 py-1.5">
        <button
          type="button"
          aria-label="축소"
          disabled={!view || view.zoom <= MIN_ZOOM}
          onClick={() => zoomBy(1 / BUTTON_STEP)}
          className={REVIEW_BTN_SM}
        >
          −
        </button>
        <span className="w-[46px] text-center text-[12px] text-sz-n-700 tabular-nums">
          {view ? `${Math.round(view.zoom * 100)}%` : "—"}
        </span>
        <button
          type="button"
          aria-label="확대"
          disabled={!view || view.zoom >= MAX_ZOOM}
          onClick={() => zoomBy(BUTTON_STEP)}
          className={REVIEW_BTN_SM}
        >
          +
        </button>
        <button
          type="button"
          disabled={!view}
          onClick={() => rotate(0)}
          className={REVIEW_BTN_SM}
        >
          화면에 맞추기
        </button>
        <div className="ml-auto flex gap-1.5">
          <button
            type="button"
            aria-label="왼쪽으로 90도 돌리기"
            title="왼쪽으로 돌리기"
            disabled={!view}
            onClick={() => rotate(-90)}
            className={REVIEW_BTN_SM}
          >
            ↺ 90°
          </button>
          <button
            type="button"
            aria-label="오른쪽으로 90도 돌리기"
            title="오른쪽으로 돌리기"
            disabled={!view}
            onClick={() => rotate(90)}
            className={REVIEW_BTN_SM}
          >
            ↻ 90°
          </button>
          <OpenOriginal url={document.url} />
        </div>
      </div>
    </div>
  );
}

function OpenOriginal({ url }: { url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={REVIEW_BTN_SM}
    >
      원본 열기 ↗
    </a>
  );
}
