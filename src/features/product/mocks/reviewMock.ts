/*
  재검토 기한(AF-56 · AG-2)과 「브랜드가 고친 내용」(AF-55)은 서버가 아직 내리지 않는다.
  개발 서버에서만 재검토 대기 상품에 예시를 붙인다 — 배포본은 서버 응답을 그대로 돌려주고 화면이 「준비 중」으로 적는다.
*/
import { DEV_MOCK_ENABLED } from "@/common/utils/devMock";
import { parseServerDateTime } from "@/common/utils/formatDate";
import type {
  AdminProductDetail,
  AdminProductListResponse,
} from "@/features/product/services/productService";

/** 브랜드가 마지막으로 고친 날 + 7일(그날 23:59) */
const dueAfter = (modifiedAt: string) =>
  parseServerDateTime(modifiedAt).add(7, "day").endOf("day").toISOString();

export function withMockReviewDue(
  data: AdminProductListResponse
): AdminProductListResponse {
  if (!DEV_MOCK_ENABLED) return data;
  return {
    ...data,
    content: data.content.map((item) =>
      item.displayStatus === "PENDING_REVIEW" && item.modifiedAt
        ? { reviewDueAt: dueAfter(item.modifiedAt), ...item }
        : item
    ),
  };
}

export function withMockReview(data: AdminProductDetail): AdminProductDetail {
  if (!DEV_MOCK_ENABLED || data.displayStatus !== "PENDING_REVIEW") return data;
  const fixedAt = data.processingHistory?.find(
    (item) => item.historyType === "PENDING_REVIEW"
  )?.createdAt;
  const images = [
    data.representativeImageUrl,
    ...(data.coverImageUrls ?? []),
  ].filter((url): url is string => !!url);

  return {
    reviewDueAt: fixedAt ? dueAfter(fixedAt) : null,
    changes: [
      {
        label: "상품 설명",
        before: { text: "여드름 완화에 도움을 주는 순한 클렌징 워터입니다." },
        after: { text: "물처럼 가볍게 닦이는 순한 클렌징 워터입니다." },
      },
      ...(images.length > 1
        ? [
            {
              label: "상품 이미지",
              before: {
                images: images.map((url, index) => ({
                  url,
                  mark:
                    index === images.length - 1 ? ("REMOVED" as const) : null,
                })),
              },
              after: {
                images: images.slice(0, -1).map((url) => ({ url, mark: null })),
              },
            },
          ]
        : []),
    ],
    ...data,
  };
}
