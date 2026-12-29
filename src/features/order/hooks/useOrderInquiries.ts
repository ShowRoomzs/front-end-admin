import { INQUIRY_DETAIL_QUERY_KEY } from "@/features/inquiry/constants/queryKey";
import { inquiryService } from "@/features/inquiry/services/inquiryService";
import type {
  InquiryDetail,
  InquiryDetailParams,
} from "@/features/inquiry/types/inquiry";
import type { AdminOrderInquiry } from "@/features/order/types";
import { useQueries } from "@tanstack/react-query";

const NO_FILTER: InquiryDetailParams = {
  status: "ALL",
  type: null,
  keyword: "",
  userId: "",
};

/** 주문 상세는 문의의 번호 · 글 · 사진을 주지 않아 문의마다 따로 받는다 */
export function useOrderInquiries(inquiries: Array<AdminOrderInquiry>) {
  return useQueries({
    queries: inquiries.map(({ inquiryId }) => ({
      queryKey: [INQUIRY_DETAIL_QUERY_KEY, inquiryId, NO_FILTER],
      queryFn: () => inquiryService.getInquiryDetail(inquiryId, NO_FILTER),
      retry: false,
    })),
    combine: (results) =>
      new Map(
        results
          .map((result) => result.data)
          .filter((detail): detail is InquiryDetail => !!detail)
          .map((detail) => [detail.inquiryId, detail])
      ),
  });
}

/** 소비자가 처음 쓴 글과 사진 */
export function firstMessage(detail: InquiryDetail | undefined) {
  return detail?.thread.find((message) => message.role === "USER");
}
