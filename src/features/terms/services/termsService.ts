import { apiInstance } from "@/common/lib/apiInstance";
import {
  ApiNotReadyError,
  DEV_MOCK_ENABLED,
  mockDelay,
} from "@/common/utils/devMock";
import type {
  TermsContentPreviewResponse,
  TermsDocumentDetail,
  TermsDocumentRegisterRequest,
  TermsListResponse,
  TermsVersionDetail,
  TermsVersionRegisterRequest,
} from "@/features/terms/types/terms";

const BASE_PATH = "/admin/terms";

/**
 * 약관 API에는 **수정·삭제 엔드포인트가 없다.**
 *
 * 서버에도 없고 여기에도 두지 않는다 — 동의 기록이 "동의한 버전"을 참조하므로 원문이
 * 바뀌면 누가 무엇에 동의했는지가 무너진다(§21 성격). 개정은 새 버전 등록뿐이다.
 */
export const termsService = {
  /** 문서는 8개뿐이라 쪽을 나누지 않고 한 번에 받는다 */
  getTermsList: async () => {
    const { data: response } = await apiInstance.get<TermsListResponse>(
      BASE_PATH,
      { params: { page: 1, size: 100, type: "ALL" } }
    );
    return response.content;
  },
  getTermsDocument: async (documentId: number) => {
    const { data: response } = await apiInstance.get<TermsDocumentDetail>(
      `${BASE_PATH}/${documentId}`
    );
    return response;
  },
  getTermsVersion: async (documentId: number, versionId: number) => {
    const { data: response } = await apiInstance.get<TermsVersionDetail>(
      `${BASE_PATH}/${documentId}/versions/${versionId}`
    );
    return response;
  },
  /**
   * 본문 미리보기 — 서버가 등록 때와 같은 규칙으로 정리한 본문을 돌려준다(저장하지 않는다).
   */
  previewContent: async (content: string) => {
    const { data: response } =
      await apiInstance.post<TermsContentPreviewResponse>(
        `${BASE_PATH}/content-preview`,
        { content }
      );
    return response;
  },
  registerDocument: async (data: TermsDocumentRegisterRequest) => {
    const response = await apiInstance.post(BASE_PATH, data);
    return response.data;
  },
  registerVersion: async (
    documentId: number,
    data: TermsVersionRegisterRequest
  ) => {
    const response = await apiInstance.post(
      `${BASE_PATH}/${documentId}/versions`,
      data
    );
    return response.data;
  },
  /** 시행 예정 버전의 등록 취소 — 서버에 아직 없다(AJ-9). 개발 서버에서만 창을 확인한다 */
  cancelVersion: async (): Promise<void> => {
    if (!DEV_MOCK_ENABLED) throw new ApiNotReadyError("약관 등록 취소");
    await mockDelay(null);
  },
};
