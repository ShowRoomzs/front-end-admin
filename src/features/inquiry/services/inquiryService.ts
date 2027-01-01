import { apiInstance } from "@/common/lib/apiInstance";
import type {
  BrandCheckRequest,
  BrandCheckResponse,
  InquiryAnswerRequest,
  InquiryAnswerResponse,
  InquiryDetail,
  InquiryDetailParams,
  InquiryListParams,
  InquiryListResponse,
  InquiryTypeOption,
} from "@/features/inquiry/types/inquiry";

const BASE_PATH = "/admin/inquiries";

export const inquiryService = {
  getInquiryList: async (params: InquiryListParams) => {
    const { data: response } = await apiInstance.get<InquiryListResponse>(
      BASE_PATH,
      { params: { ...params, userId: params.userId || undefined } }
    );
    return response;
  },
  /** 답변할 문의 수 — 왼쪽 메뉴의 숫자와 같다(반려 이의는 빠진다) */
  getToAnswerCount: async () => {
    const { data: response } = await apiInstance.get<{
      unansweredCount: number;
    }>(`${BASE_PATH}/summary`);
    return response.unansweredCount;
  },
  /**
   * 유형 셀렉트 옵션. 하드코딩하지 않는다 — FAQ 카테고리와 enum을 공유하므로
   * 한쪽이 바뀌면 서버가 내려주는 목록만 달라지면 된다(§17-2-1 단일 소스 원칙).
   */
  getInquiryTypes: async () => {
    const { data: response } = await apiInstance.get<Array<InquiryTypeOption>>(
      `${BASE_PATH}/types`
    );
    return response;
  },
  getInquiryDetail: async (inquiryId: number, params?: InquiryDetailParams) => {
    const { data: response } = await apiInstance.get<InquiryDetail>(
      `${BASE_PATH}/${inquiryId}`,
      {
        params: params && { ...params, userId: params.userId || undefined },
        suppressErrorToast: true,
      }
    );
    return response;
  },
  /** 브랜드의 운영팀 채널에 「소비자 문의 확인」을 보낸다. 답변 기한은 접수 + 3영업일이 된다 */
  requestBrandCheck: async (inquiryId: number, data: BrandCheckRequest) => {
    const { data: response } = await apiInstance.post<BrandCheckResponse>(
      `${BASE_PATH}/${inquiryId}/brand-check`,
      data
    );
    return response;
  },
  registerAnswer: async (inquiryId: number, data: InquiryAnswerRequest) => {
    const { data: response } = await apiInstance.post<InquiryAnswerResponse>(
      `${BASE_PATH}/${inquiryId}/answer`,
      data,
      // 먼저 답변됐거나 지운 문의면 화면이 따로 알린다
      { suppressErrorToast: true }
    );
    return response;
  },
};
