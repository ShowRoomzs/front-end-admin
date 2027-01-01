import { CHANGE_REQUEST_TYPE_LABELS } from "@/features/changeRequest/constants/params";
import type { ChangeRequestType } from "@/features/changeRequest/services/changeRequestService";

/** 서버가 새 유형을 추가해도 화면이 죽지 않게 — 화면 이름 → 서버 typeLabel → 코드 */
export function getTypeLabel(
  type: ChangeRequestType,
  serverLabel?: string | null
) {
  return CHANGE_REQUEST_TYPE_LABELS[type] ?? serverLabel ?? type;
}
