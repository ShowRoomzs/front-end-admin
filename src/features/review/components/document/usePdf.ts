import { useQuery } from "@tanstack/react-query";

/** PDF를 열고 장마다 크기를 읽는다. 저장소가 다른 주소의 읽기를 막으면(CORS) 실패한다 */
export function usePdf(url: string, enabled: boolean) {
  return useQuery({
    queryKey: ["review-pdf", url],
    queryFn: async () => {
      const { loadPdf } = await import("@/features/review/utils/pdf");
      const pdf = await loadPdf(url);
      const sizes = await Promise.all(
        Array.from({ length: pdf.numPages }, async (_, index) => {
          const page = await pdf.getPage(index + 1);
          const { width, height } = page.getViewport({ scale: 1 });
          return { width, height };
        })
      );
      return { pdf, sizes };
    },
    enabled,
    retry: false,
    staleTime: Infinity,
    // 캐시에서 내려간 PDF를 다시 쓰지 않도록 화면을 떠나면 바로 버린다
    gcTime: 0,
    // PDF 문서 객체는 복사 · 비교할 수 없다
    structuralSharing: false,
  });
}
