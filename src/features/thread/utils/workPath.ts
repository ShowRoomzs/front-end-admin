import {
  CONTRACT_DETAIL_PATH,
  GROUP_BUY_DETAIL_PATH,
  SETTLEMENT_DETAIL_PATH,
} from "@/features/thread/constants/params";
import type { OngoingItem } from "@/features/thread/types";

const CONTRACT_STAGES = [
  "TERMINATION",
  "REVIEW_PENDING",
  "REVIEW_REJECTED",
  "SIGNING",
  "CONCLUSION_PENDING",
  "CONCLUDED",
];
const SETTLEMENT_STAGES = [
  "REVIEWING",
  "ADJUSTING",
  "BEFORE_PAYOUT",
  "PAYOUT_PAUSED",
  "SCHEDULED",
  "REQUESTED",
  "FAILED",
];

/** 계약 · 공구 · 정산을 한 목록으로 받은 줄 — 단계 코드로 어느 상세인지 가린다 */
export function workPath({ id, stage }: OngoingItem) {
  if (CONTRACT_STAGES.includes(stage)) return `${CONTRACT_DETAIL_PATH}/${id}`;
  if (SETTLEMENT_STAGES.includes(stage)) {
    return `${SETTLEMENT_DETAIL_PATH}/${id}`;
  }
  return `${GROUP_BUY_DETAIL_PATH}/${id}`;
}
