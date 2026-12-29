import { CHANGE_REQUEST_TYPE_LABELS } from "@/features/changeRequest/constants/params";
import type {
  ChangeRequestRequester,
  ChangeRequestType,
} from "@/features/changeRequest/services/changeRequestService";

interface RequesterSource {
  requester?: ChangeRequestRequester | null;
  brandName: string | null;
  marketId?: number | null;
}

/** 요청자를 하나로 맞춘다. `requester`가 없는 옛 응답은 브랜드 요청뿐이라 브랜드로 메운다 */
export function resolveRequester(
  source: RequesterSource
): ChangeRequestRequester {
  if (source.requester) {
    return source.requester;
  }
  return {
    type: "BRAND",
    id: source.marketId ?? null,
    name: source.brandName ?? "—",
  };
}

/** 서버가 새 유형을 추가해도 화면이 죽지 않게 — 화면 이름 → 서버 typeLabel → 코드 */
export function getTypeLabel(
  type: ChangeRequestType,
  serverLabel?: string | null
) {
  return CHANGE_REQUEST_TYPE_LABELS[type] ?? serverLabel ?? type;
}
