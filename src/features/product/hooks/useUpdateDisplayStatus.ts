import {
  PRODUCT_DETAIL_QUERY_KEY,
  PRODUCT_LIST_QUERY_KEY,
} from "@/features/product/constants/queryKey";
import {
  productService,
  type KeepHiddenData,
  type UpdateDisplayStatusData,
} from "@/features/product/services/productService";
import { useMutation, useQueryClient } from "@tanstack/react-query";

/** 미진열 · 미진열 유지 · 다시 진열. 실패해도 새로 받는다 — 그사이 브랜드가 삭제했거나(409) 다른 운영자가 처리했을 수 있다 */
export function useUpdateDisplayStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: {
      productId: number;
      data: UpdateDisplayStatusData | KeepHiddenData;
    }) => {
      const { productId, data } = variables;
      return "displayStatus" in data
        ? productService.updateDisplayStatus(productId, data)
        : productService.keepHidden(productId, data);
    },
    onSettled: (_data, _error, { productId }) => {
      queryClient.invalidateQueries({ queryKey: [PRODUCT_LIST_QUERY_KEY] });
      queryClient.invalidateQueries({
        queryKey: [PRODUCT_DETAIL_QUERY_KEY, productId],
      });
    },
  });
}
