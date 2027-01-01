import type {
  IssueListItem,
  IssuePanel,
  SettlementParty,
} from "@/features/thread/types";
import { withSubjectParticle, won } from "@/features/thread/utils/format";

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

/** 목록의 짧은 결과 */
export function issueRowText(issue: IssueListItem) {
  switch (issue.status) {
    case "AGREED":
      return issue.agreedRewardAmount === null
        ? "합의"
        : `${won(issue.agreedRewardAmount)}으로 합의`;
    case "EXPIRED":
      return "기한 지남 · 원래 금액";
    case "WITHDRAWN":
      return "요청 철회 · 원래 금액";
    default:
      return issue.responderName
        ? turnText(issue.responderName)
        : "답변을 기다리는 중";
  }
}
