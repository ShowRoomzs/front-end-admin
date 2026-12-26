import { PRODUCT_LIST_QUERY_KEY } from "@/features/product/constants/queryKey";
import {
  productService,
  type AdminProductParams,
} from "@/features/product/services/productService";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

export function useGetProductList(params: AdminProductParams) {
  return useQuery({
    queryKey: [PRODUCT_LIST_QUERY_KEY, params],
    queryFn: () => productService.getProductList(params),
    // 탭 · 쪽을 바꿀 때 표가 깜빡이지 않게 새 목록이 올 때까지 이전 목록을 둔다
    placeholderData: keepPreviousData,
  });
}
