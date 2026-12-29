import type {
  AdjustmentStatus,
  IssuePanel,
  MessageItem,
  SettlementParty,
} from "@/features/thread/types";
import { withSubjectParticle, won } from "@/features/thread/utils/format";

export interface Proposal {
  id: number;
  name: string;
  /** 처음 한 번은 요청, 그 뒤는 제안 */
  action: "요청" | "제안";
  amount: number;
  at: string;
}

/** 「소연 쇼룸이 답할 차례」 */
export const turnText = (name: string) =>
  `${withSubjectParticle(name)} 답할 차례`;

export const partyName = (issue: IssuePanel, party: SettlementParty) =>
  party === "SELLER" ? issue.brand.name : issue.influencer.name;

/** 오른쪽 제목 */
export function issueTitle(issue: IssuePanel) {
  const { agreedRewardAmount, finalRewardAmount, currentProposal } =
    issue.settlement;
  const agreed = agreedRewardAmount ?? finalRewardAmount;
  switch (issue.status) {
    case "AGREED":
      return agreed === null ? "합의" : `${won(agreed)}으로 합의`;
    case "EXPIRED":
      return "기한 지남 · 원래 금액으로 확정";
    case "WITHDRAWN":
      return "요청 철회 · 원래 금액으로 확정";
    default:
      return currentProposal
        ? turnText(currentProposal.responderName)
        : "답변을 기다리는 중";
  }
}

/** 원래 금액으로 끝난 이슈 — 목록의 짧은 결과 */
export const ORIGINAL_RESULT: Partial<Record<AdjustmentStatus, string>> = {
  EXPIRED: "기한 지남 · 원래 금액",
  WITHDRAWN: "요청 철회 · 원래 금액",
};

/** 요청과 제안 — 상세에는 마지막 하나만 있어 기록의 카드에서 모은다(AJ-47) */
export function collectProposals(
  issue: IssuePanel,
  messages: Array<MessageItem>
): Array<Proposal> {
  return messages.flatMap((message) => {
    const type = message.card?.cardType;
    const detail = message.card?.detail?.adjustment;
    if (
      (type !== "SETTLEMENT_ADJUSTMENT_REQUEST" &&
        type !== "SETTLEMENT_ADJUSTMENT_COUNTER") ||
      detail?.rewardAmount === undefined
    ) {
      return [];
    }
    return {
      id: message.messageId,
      name:
        detail.proposerName ??
        partyName(issue, detail.proposerType ?? issue.requesterType),
      action: type === "SETTLEMENT_ADJUSTMENT_REQUEST" ? "요청" : "제안",
      amount: detail.rewardAmount,
      at: message.createdAt,
    };
  });
}
