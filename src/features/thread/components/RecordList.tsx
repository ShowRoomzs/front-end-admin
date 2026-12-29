import Attachments from "@/features/thread/components/Attachments";
import { DayMark } from "@/features/thread/components/MessageScroll";
import { PARTY_LABEL } from "@/features/thread/constants/params";
import type {
  IssuePanel,
  MessageItem,
  SettlementParty,
} from "@/features/thread/types";
import { formatTime, operatorLabel, won } from "@/features/thread/utils/format";
import { partyName } from "@/features/thread/utils/issue";

interface RecordRow {
  message: MessageItem;
  /** 한 줄로 조용히 적는 일 */
  quiet?: string;
  name?: string;
  role?: string;
  /** 「180,528원 요청」 */
  headline?: string;
  text?: string | null;
}

/** 오른쪽 제목과 같은 말을 되풀이하는 카드는 뺀다 */
function toRow(
  message: MessageItem,
  issue: IssuePanel | null
): RecordRow | null {
  const { card } = message;
  if (!card) {
    if (message.messageType === "SYSTEM") {
      return message.content ? { message, quiet: message.content } : null;
    }
    const isAdmin = message.senderType === "ADMIN";
    return {
      message,
      name: isAdmin
        ? operatorLabel(message.operatorName)
        : (message.senderName ?? ""),
      role: isAdmin
        ? "운영팀"
        : PARTY_LABEL[message.senderType as SettlementParty],
      text: message.content,
    };
  }

  const detail = card.detail?.adjustment ?? {};
  const act = (
    party: SettlementParty | undefined,
    name: string | undefined,
    headline: string,
    text?: string
  ): RecordRow => {
    const who = party ?? issue?.requesterType;
    return {
      message,
      name: name ?? (issue && who ? partyName(issue, who) : ""),
      role: who && PARTY_LABEL[who],
      headline,
      text,
    };
  };
  const amount = detail.rewardAmount;

  switch (card.cardType) {
    case "SETTLEMENT_ADJUSTMENT_OPENED":
    case "SETTLEMENT_ADJUSTMENT_AGREED":
      return null;
    case "SETTLEMENT_ADJUSTMENT_REQUEST":
    case "SETTLEMENT_ADJUSTMENT_COUNTER":
      return act(
        detail.proposerType,
        detail.proposerName,
        [
          amount !== undefined && won(amount),
          card.cardType === "SETTLEMENT_ADJUSTMENT_REQUEST" ? "요청" : "제안",
        ]
          .filter(Boolean)
          .join(" "),
        detail.reason
      );
    case "SETTLEMENT_ADJUSTMENT_ACCEPTED":
      return act(
        detail.responderType ?? detail.agreedByType,
        detail.responderName ?? detail.agreedByName,
        amount !== undefined ? `${won(amount)}에 동의` : "동의"
      );
    case "SETTLEMENT_ADJUSTMENT_REJECTED":
      return act(detail.responderType, detail.responderName, card.title);
    case "SETTLEMENT_ADJUSTMENT_WITHDRAWN":
      return act(
        detail.withdrawnByType ?? detail.agreedByType,
        detail.withdrawnByName ?? detail.agreedByName,
        "요청 철회"
      );
    case "SETTLEMENT_ADJUSTMENT_DEADLINE_NOTICE":
      return { message, quiet: "합의 기한 하루 전 안내를 두 사람에게 보냄" };
    case "SETTLEMENT_ADJUSTMENT_EXPIRED": {
      const original =
        detail.finalRewardAmount ?? issue?.settlement.originalRewardAmount;
      return {
        message,
        quiet: `합의 기한이 지나 원래 금액${original === undefined ? "" : ` ${won(original)}`}으로 확정`,
      };
    }
    default:
      return { message, quiet: card.event?.text ?? card.title };
  }
}

/** 시안 20b 가운데 — 말풍선 없이 위에서 아래로 읽는 기록 */
export default function RecordList(props: {
  messages: Array<MessageItem>;
  issue: IssuePanel | null;
}) {
  const { messages, issue } = props;
  const rows = messages.flatMap((message) => toRow(message, issue) ?? []);
  if (rows.length === 0) {
    return (
      <p className="py-12 text-center text-[13px] text-sz-n-600">
        아직 나눈 대화가 없습니다
      </p>
    );
  }

  return rows.map((row, index) => {
    const { message, quiet, name, role, headline, text } = row;
    const time = (
      <time className="ml-auto shrink-0 pl-3 text-[12px] font-normal tabular-nums text-sz-n-600">
        {formatTime(message.createdAt)}
      </time>
    );
    return (
      <div key={message.messageId}>
        <DayMark
          at={message.createdAt}
          previousAt={rows[index - 1]?.message.createdAt}
        />
        <article className="border-b border-sz-n-100 pb-[15px] pt-3.5">
          {quiet ? (
            <p className="flex items-baseline break-keep text-[13px] leading-5 text-sz-n-700">
              {quiet}
              {time}
            </p>
          ) : (
            <>
              <h4 className="flex items-baseline text-[14px] font-semibold leading-[22px] text-sz-n-900">
                <span className="truncate">{name}</span>
                <span className="ml-1.5 shrink-0 text-[13px] font-normal text-sz-n-600">
                  {role}
                </span>
                {time}
              </h4>
              {headline && (
                <p className="mt-1 text-[16px] font-semibold leading-6 tabular-nums text-sz-n-900">
                  {headline}
                </p>
              )}
              {text && (
                <p className="mt-0.5 whitespace-pre-line break-keep text-[14px] leading-[23px] text-sz-n-900 [overflow-wrap:anywhere]">
                  {text}
                </p>
              )}
              <Attachments items={message.attachments} className="mt-2" />
            </>
          )}
        </article>
      </div>
    );
  });
}
