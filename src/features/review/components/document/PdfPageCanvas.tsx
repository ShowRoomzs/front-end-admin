import type { PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import { useEffect, useRef } from "react";

/** PDF 한 장을 canvas에 그린다. 크기는 부모가 CSS로 정하고 여기서는 선명도(pixelWidth)만 정한다 */
export default function PdfPageCanvas(props: {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  pixelWidth: number;
  className?: string;
}) {
  const { pdf, pageNumber, pixelWidth, className } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let isActive = true;
    let cancel: (() => void) | undefined;

    const draw = async () => {
      const page = await pdf.getPage(pageNumber);
      const canvas = canvasRef.current;
      if (!isActive || !canvas) {
        return;
      }
      const natural = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: pixelWidth / natural.width });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const task = page.render({ canvas, viewport });
      cancel = () => task.cancel();
      await task.promise;
    };
    // 화면을 떠나며 멈춘 그리기는 오류가 아니다
    draw().catch((error: unknown) => {
      if (isActive) {
        console.error(error);
      }
    });

    return () => {
      isActive = false;
      cancel?.();
    };
  }, [pageNumber, pdf, pixelWidth]);

  return <canvas ref={canvasRef} className={className} />;
}
