import type { HistoryEntry } from "@/common/components/Panel/HistorySection";
import { ACTOR_LABEL, type Detail } from "@/features/groupBuy/utils/view";

/** 요청 · 의견은 누가 했는지 앞에 붙인다 — 「브랜드가 중단 요청」 */
const BY_ACTOR: Record<string, string> = {
  EXTENSION_REQUESTED: "기간 연장 요청",
  EXTENSION_ACCEPTED: "기간 연장 수락",
  EXTENSION_REJECTED: "기간 연장 거절",
  EARLY_CLOSE_REQUESTED: "조기 마감 요청",
  SUSPENSION_REQUESTED: "중단 요청",
  APPEAL_SUBMITTED: "의견 제출",
};

/** 처리 이력 글자. 준비 완료(READY)는 승인 · 물량 확보와 같은 때라 적지 않는다 */
const EVENT_LABEL: Record<string, string> = {
  CREATED: "공구 생성",
  STOCK_CONFIRMED: "준비 물량 확보",
  POST_SUBMITTED: "오픈 승인 요청",
  OPEN_APPROVED: "오픈 승인",
  OPEN_REJECTED: "오픈 승인 반려",
  OPENED: "판매 시작",
  POST_EDITED: "게시물 본문 수정",
  POST_HIDDEN: "게시물 노출 중지",
  POST_HIDE_KEPT: "게시물 노출 중지 유지",
  POST_UNHIDDEN: "게시물 다시 노출",
  EXTENSION_EXPIRED: "기간 연장 요청 만료",
  EARLY_CLOSE_REJECTED: "조기 마감 요청 반려",
  EARLY_CLOSED: "조기 마감 승인",
  SUSPENSION_REJECTED: "중단 요청 반려",
  SUSPENDED: "중단 승인",
  SUSPENSION_NOTICED: "중단 예고",
  SUSPENSION_WITHDRAWN: "중단 철회",
  SUSPENDED_BY_ADMIN: "중단 집행",
  SUSPENDED_EMERGENCY: "바로 중단(긴급)",
  TERMINATED_BY_CONTRACT: "계약 해지",
  ENDED: "판매 종료",
  ISSUE_OPENED: "이슈 열림",
  FULFILLMENT_CONFIRMED: "계약 이행 확인",
  FULFILLMENT_DISPUTED: "계약 미이행 확인",
  FULFILLMENT_AUTO_CONFIRMED: "계약 이행 자동 확인",
  FULFILLMENT_AGREED: "계약 이행 합의",
  FULFILLMENT_RESOLVED: "정산 보류 해제",
  SALES_FINALIZED: "주문 모두 완료",
  SETTLED: "정산 완료",
};

/** 계약 해지 요청은 공구 이력에 없다 — 상세의 마지막 요청으로 한 줄을 만든다 */
function terminationEntry(
  termination: Detail["contractTermination"]
): Array<HistoryEntry> {
  if (!termination?.requesterType || !termination.requestedAt) return [];
  const actor = ACTOR_LABEL[termination.requesterType];
  return [
    {
      key: "contract-termination-request",
      label: `${actor}가 계약 해지 요청`,
      at: termination.requestedAt,
      actor: termination.requesterName ?? actor,
    },
  ];
}

/** 서버 이력(최신순) → 처리 이력 */
export function toHistoryEntries({
  history,
  contractTermination,
}: Pick<Detail, "history" | "contractTermination">): Array<HistoryEntry> {
  const entries = history.flatMap((entry, index) => {
    const { eventType, actorType, occurredAt } = entry;
    const label =
      eventType in BY_ACTOR
        ? `${ACTOR_LABEL[actorType]}${actorType === "ADMIN" || actorType === "SYSTEM" ? "이" : "가"} ${BY_ACTOR[eventType]}`
        : EVENT_LABEL[eventType];
    if (!label) return [];
    return [
      {
        key: `${eventType}-${occurredAt}-${index}`,
        label,
        at: occurredAt,
        actor: entry.actorDisplayName ?? ACTOR_LABEL[actorType],
      },
    ];
  });
  const request = terminationEntry(contractTermination);
  if (request.length === 0) return entries;
  return [...entries, ...request].sort(
    (a, b) => Date.parse(b.at ?? "") - Date.parse(a.at ?? "")
  );
}
