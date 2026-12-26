import {
  PRODUCT_LIST_PATH,
  productPath,
} from "@/features/product/constants/params";
import { Navigate, useParams } from "react-router-dom";

/** 옛 상세 주소(`/product/list/12`) — 저장해 둔 링크로 들어와도 목록에서 그 상품이 골라져 열린다 */
export default function ProductLinkRedirect() {
  const productId = Number(useParams<{ productId: string }>().productId);

  return (
    <Navigate
      replace
      to={
        Number.isInteger(productId) && productId > 0
          ? productPath(productId)
          : PRODUCT_LIST_PATH
      }
    />
  );
}
