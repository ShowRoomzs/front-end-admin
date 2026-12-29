import { queryClient } from "@/common/lib/queryClient";
import {
  TERMS_DOCUMENT_QUERY_KEY,
  TERMS_QUERY_KEY,
  TERMS_VERSION_QUERY_KEY,
} from "@/features/terms/constants/queryKey";
import { termsService } from "@/features/terms/services/termsService";
import type {
  TermsDocumentDetail,
  TermsDocumentRegisterRequest,
  TermsVersionRegisterRequest,
} from "@/features/terms/types/terms";
import { useMutation, useQueries, useQuery } from "@tanstack/react-query";

export function useGetTermsList() {
  return useQuery({
    queryKey: [TERMS_QUERY_KEY],
    queryFn: termsService.getTermsList,
  });
}

/**
 * 문서마다 버전 목록을 함께 받는다 — 목록 응답에는 시행 중인 버전 하나만 있어
 * 「시행 예정」과 가장 최근에 등록한 버전을 알 수 없다(AJ-10).
 */
export function useGetTermsDocuments(documentIds: Array<number>) {
  return useQueries({
    queries: documentIds.map((documentId) => ({
      queryKey: [TERMS_DOCUMENT_QUERY_KEY, documentId],
      queryFn: () => termsService.getTermsDocument(documentId),
    })),
    combine: (results) => ({
      isPending: results.some((result) => result.isPending),
      isError: results.some((result) => result.isError),
      refetch: () => results.forEach((result) => void result.refetch()),
      byId: new Map<number, TermsDocumentDetail>(
        results.flatMap(({ data }) =>
          data ? [[data.documentId, data] as const] : []
        )
      ),
    }),
  });
}

/** 등록한 본문은 바뀌지 않으므로 한 번 받은 버전을 다시 부르지 않아도 되지만, 상태(시행 중)는 바뀐다 */
export function useGetTermsVersion(
  documentId: number | undefined,
  versionId: number | undefined
) {
  return useQuery({
    queryKey: [TERMS_VERSION_QUERY_KEY, documentId, versionId],
    queryFn: () => termsService.getTermsVersion(documentId!, versionId!),
    enabled: documentId !== undefined && versionId !== undefined,
  });
}

const refreshTerms = () =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: [TERMS_QUERY_KEY] }),
    queryClient.invalidateQueries({ queryKey: [TERMS_DOCUMENT_QUERY_KEY] }),
    queryClient.invalidateQueries({ queryKey: [TERMS_VERSION_QUERY_KEY] }),
  ]);

export function usePreviewTermsContent() {
  return useMutation({ mutationFn: termsService.previewContent });
}

/** 아직 서버에 없는 문서의 첫 버전 — 문서를 만들면서 v1.0을 함께 등록한다 */
export function useRegisterTermsDocument() {
  return useMutation({
    mutationFn: (data: TermsDocumentRegisterRequest) =>
      termsService.registerDocument(data),
    onSuccess: refreshTerms,
  });
}

export function useRegisterTermsVersion() {
  return useMutation({
    mutationFn: (request: {
      documentId: number;
      data: TermsVersionRegisterRequest;
    }) => termsService.registerVersion(request.documentId, request.data),
    onSuccess: refreshTerms,
  });
}

export function useCancelTermsVersion() {
  return useMutation({ mutationFn: termsService.cancelVersion });
}
