import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentProxy,
} from "pdfjs-dist/legacy/build/pdf.mjs";
import PdfWorker from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker";

/*
  PDF 서류 그리기 — 이 파일은 PDF를 처음 볼 때만 내려받는다(동적 import).

  글꼴을 넣지 않은 한글 PDF · 스캔 PDF(JBIG2 · JPEG 2000)를 그리려면 글자표 · 대체 글꼴 · 해독기가 따로 필요하다.
  쓰는 파일만 빌드에 넣고 이름으로 찾아 준다.
*/
const ASSET_URLS = import.meta.glob<string>(
  [
    "/node_modules/pdfjs-dist/cmaps/{Adobe-Korea1-*,KSC*,UniKS-*}.bcmap",
    "/node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}",
    "/node_modules/pdfjs-dist/wasm/{jbig2,openjpeg,qcms_bg}.wasm",
  ],
  { query: "?url", import: "default", eager: true }
);
const URL_BY_NAME = new Map(
  Object.entries(ASSET_URLS).map(([path, url]) => [
    path.slice(path.lastIndexOf("/") + 1),
    url,
  ])
);

class BundledDataFactory {
  async fetch({ filename }: { kind: string; filename: string }) {
    const url = URL_BY_NAME.get(filename);
    if (!url) {
      throw new Error(`PDF 부속 파일이 없습니다: ${filename}`);
    }
    const response = await fetch(url);
    return new Uint8Array(await response.arrayBuffer());
  }
}

GlobalWorkerOptions.workerPort = new PdfWorker();

/** 썸네일과 크게 보기가 같은 파일을 두 번 받지 않게 최근 것만 들고 있는다 */
const MAX_CACHED = 8;
const cache = new Map<string, Promise<PDFDocumentProxy>>();

async function fetchPdf(url: string) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`서류를 받지 못했습니다(${response.status})`);
  }
  return getDocument({
    data: await response.arrayBuffer(),
    BinaryDataFactory: BundledDataFactory,
    cMapPacked: true,
  }).promise;
}

export function loadPdf(url: string): Promise<PDFDocumentProxy> {
  const cached = cache.get(url);
  if (cached) {
    return cached;
  }
  const promise = fetchPdf(url);
  cache.set(url, promise);
  promise.catch(() => cache.delete(url));

  const oldest = cache.keys().next().value;
  if (cache.size > MAX_CACHED && oldest) {
    const evicted = cache.get(oldest);
    cache.delete(oldest);
    evicted?.then((pdf) => pdf.loadingTask.destroy()).catch(() => undefined);
  }
  return promise;
}
