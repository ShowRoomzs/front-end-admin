import {
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import { formatDateOnly } from "@/common/utils/formatDate";
import Attachments from "@/features/thread/components/Attachments";
import {
  CHANGE_REQUEST_PATH,
  CONTRACT_DETAIL_PATH,
  GROUP_BUY_DETAIL_PATH,
  INQUIRY_PATH,
  PARTY_LABEL,
  REQUEST_TARGET_LINK,
  SETTLEMENT_DETAIL_PATH,
} from "@/features/thread/constants/params";
import type {
  MessageCard,
  MessageItem,
  MessageRequest,
} from "@/features/thread/types";
import {
  formatKstMonthDay,
  formatKstMonthDayTime,
  formatMonthDayTime,
  formatTime,
  splitParagraphs,
  withSubjectParticle,
} from "@/features/thread/utils/format";
import type { ReactNode } from "react";

/** 시안 `.kc` — 제목 14px, 오른쪽 12px 회색, 본문 13px, 맨 아래 처리 줄 */
export function CardFrame(props: {
  title: string;
  right: ReactNode;
  /** 문단마다 하나씩. 빈 값은 그리지 않는다 */
  lines: Array<ReactNode>;
  link?: ReactNode;
  /** 링크와 같은 줄의 오른쪽 버튼 */
  action?: ReactNode;
  foot?: ReactNode;
  isOn?: boolean;
  children?: ReactNode;
}) {
  const { title, right, lines, link, action, foot, isOn, children } = props;
  return (
    <article
      className={`mb-3.5 rounded-[8px] border bg-white px-4 pb-3.5 pt-[13px] text-[13px] leading-[21px] text-sz-n-900 ${isOn ? "border-sz-accent-500" : "border-sz-n-200"}`}
    >
      <h4 className="mb-1.5 flex items-baseline justify-between gap-3 text-[14px] font-semibold leading-[21px]">
        <span className="min-w-0 break-keep [overflow-wrap:anywhere]">
          {title}
        </span>
        <small className="shrink-0 text-[12px] font-normal tabular-nums text-sz-n-600">
          {right}
        </small>
      </h4>
      <div className="space-y-1.5 whitespace-pre-line break-keep [overflow-wrap:anywhere]">
        {lines.filter(Boolean).map((line, index) => (
          <p key={index}>{line}</p>
        ))}
      </div>
      {children}
      {(link || action) && (
        <div className="mt-2 flex items-center justify-between gap-3">
          <span>{link}</span>
          {action}
        </div>
      )}
      {foot && (
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-sz-n-100 pt-3 text-[13px] tabular-nums text-sz-n-700">
          {foot}
        </div>
      )}
    </article>
  );
}

const join = (...parts: Array<string | null | undefined | false>) =>
  parts.filter(Boolean).join(" · ");

/** 이용 정지 카드의 막히는 일(AJ-20) */
const SUSPENDED_SCOPE = {
  BRAND:
    "상품 등록, 계약 작성, 연결 요청, 공구 기간 연장 요청이 차단됩니다. 진행 중인 주문과 공구는 계속 처리해 주세요.",
  INFLUENCER:
    "새 게시물, 공구 게시물 등록, 새 연결 수락, 공구 기간 연장 수락이 차단되고 새 계약의 서명이 멈춥니다. 판매 중인 공구는 계속 진행해 주세요.",
};

const EVENT_LINK = {
  CONTRACT: { path: CONTRACT_DETAIL_PATH, label: "계약 상세" },
  GROUP_BUY: { path: GROUP_BUY_DETAIL_PATH, label: "공구 상세" },
  SETTLEMENT: { path: SETTLEMENT_DETAIL_PATH, label: "정산 상세" },
  CHANGE_REQUEST: { path: CHANGE_REQUEST_PATH, label: "변경 요청" },
};

/** 카드 종류마다 다른 본문과 링크. 제목은 서버가 준 이름을 그대로 쓴다 */
function describeCard(
  message: MessageItem,
  card: MessageCard,
  role: "BRAND" | "INFLUENCER",
  memberPath: string | null
): { lines: Array<ReactNode>; link?: ReactNode } {
  const detail = card.detail ?? {};
  const notice = detail.notice ?? {};
  const sanction = detail.sanction ?? {};
  const target = join(card.groupBuyTitle, card.contractNumber);
  const contractLink = card.contractId !== null && (
    <PanelLink to={`${CONTRACT_DETAIL_PATH}/${card.contractId}`}>
      계약 상세
    </PanelLink>
  );
  const memberLink = memberPath && (
    <PanelLink to={memberPath}>
      {role === "BRAND" ? "브랜드 상세" : "인플루언서 상세"}
    </PanelLink>
  );
  const reason = (label: string | undefined, text?: string | null) => {
    const isSame = !text || text === label;
    if (!label && isSame) return null;
    return `사유: ${[label, isSame ? null : text].filter(Boolean).join(". ")}`;
  };

  switch (card.cardType) {
    case "CONTRACT_RESEND_REQUEST":
      return { lines: [target], link: contractLink };
    case "CONTRACT_ADMIN_CANCELED":
    case "CONTRACT_TERMINATED":
      return {
        lines: [
          target,
          reason(detail.reasonLabel),
          notice.body,
          notice.groupBuyClosed && "생성된 공구도 함께 종료됐어요.",
        ],
        link: contractLink,
      };
    case "CONTRACT_CLOSE_CONSENT_REQUEST": {
      const action = notice.kind === "CANCEL" ? "취소" : "해지";
      const requester =
        detail.requesterName ??
        (detail.requesterType ? PARTY_LABEL[detail.requesterType] : null);
      return {
        lines: [
          target,
          requester &&
            `${withSubjectParticle(requester)} 계약 ${action}를 요청했어요.`,
          reason(detail.reasonLabel, notice.body),
          notice.groupBuyStatusLabel &&
            `공구 상태: ${notice.groupBuyStatusLabel}`,
          `동의하시면 이 채널에 답해 주세요. 동의가 확인되면 운영팀이 계약을 ${action}하고 결과를 알려 드려요.`,
        ],
        link: contractLink,
      };
    }
    case "GROUP_BUY_SUSPENSION_NOTICE":
      return {
        lines: [
          join(card.groupBuyTitle, notice.groupBuyNumber),
          reason(notice.reasonClauseLabel ?? detail.reasonLabel),
          notice.body,
          join(
            notice.executeScheduledAt &&
              `중단 예정 ${formatKstMonthDayTime(notice.executeScheduledAt)}`,
            notice.appealDeadlineAt &&
              `의견 제출 기한 ${formatKstMonthDayTime(notice.appealDeadlineAt)}`
          ),
          role === "BRAND"
            ? "예고만으로 판매는 멈추지 않아요. 의견은 공구 상세에서 내 주세요."
            : "예고만으로 판매는 멈추지 않아요. 의견이 있으면 이 채널에 남겨 주세요.",
        ],
        link: notice.groupBuyId !== undefined && (
          <PanelLink to={`${GROUP_BUY_DETAIL_PATH}/${notice.groupBuyId}`}>
            공구 상세
          </PanelLink>
        ),
      };
    case "ACCOUNT_SUSPENDED": {
      const from = formatDateOnly(detail.processedAt ?? message.createdAt);
      const payout = sanction.payoutHeld
        ? "정산은 확정까지 진행되며, 정지가 풀리면 다음 영업일에 지급됩니다."
        : "정산은 예정대로 진행됩니다.";
      return {
        lines: [
          reason(
            sanction.reasonLabel ?? detail.reasonLabel,
            sanction.reasonDetail
          ),
          join(
            sanction.endsOn
              ? `정지 기간 ${from} ~ ${formatKstMonthDay(sanction.endsOn)}`
              : `정지 기간 ${from}부터`,
            sanction.appealDeadlineAt &&
              `이의 신청 기한 ${formatKstMonthDay(sanction.appealDeadlineAt)}까지`
          ),
          SUSPENDED_SCOPE[role],
          `${payout} 하실 말씀이 있으면 이 채널에 남겨 주세요.`,
        ],
        link: memberLink,
      };
    }
    case "ACCOUNT_SUSPENSION_RELEASED":
      return {
        lines: [
          reason(
            sanction.reasonLabel ?? detail.reasonLabel,
            sanction.reasonDetail
          ),
        ],
        link: memberLink,
      };
    case "CONSUMER_INQUIRY_CHECK": {
      const check = detail.inquiryCheck;
      if (!check) return { lines: [] };
      const items = check.items
        .map(
          (item) => `${item.productName} ${item.quantity.toLocaleString()}개`
        )
        .join(", ");
      return {
        lines: [join(items, check.orderNumber), check.body],
        link: check.inquiryId !== undefined && (
          <PanelLink to={`${INQUIRY_PATH}?sel=${check.inquiryId}`}>
            1:1 문의
          </PanelLink>
        ),
      };
    }
    case "OPERATOR_BROADCAST":
      return {
        lines: splitParagraphs(detail.broadcast?.content ?? message.content),
      };
    case "THREAD_EVENT": {
      const link = card.event?.linkType && EVENT_LINK[card.event.linkType];
      const text = card.event?.text ?? message.content;
      return {
        lines: [text === card.title ? null : text],
        link: link && card.event?.linkId && (
          <PanelLink to={`${link.path}/${card.event.linkId}`}>
            {link.label}
          </PanelLink>
        ),
      };
    }
    default:
      return {
        lines: [message.content === card.title ? null : message.content],
      };
  }
}

/** 브랜드 확인 카드의 맨 아래 줄 */
const INQUIRY_CHECK_FOOT = {
  REQUESTED: "브랜드 답변을 기다리는 중",
  ANSWERED: "브랜드가 답변함",
  CLOSED: "브랜드 답변 없이 종료",
};

/** 운영팀 채널의 안내 · 요청 카드 */
export default function ChannelCard(props: {
  message: MessageItem;
  card: MessageCard;
  role: "BRAND" | "INFLUENCER";
  memberPath: string | null;
  /** 「읽음」 · 「안 읽음」 */
  readMark: ReactNode;
  isResending: boolean;
  onResend: (messageId: number) => void;
}) {
  const { message, card, role, memberPath, isResending, onResend } = props;
  const { lines, link } = describeCard(message, card, role, memberPath);
  const isResend = card.action?.type === "RESEND_NOTICE";
  const time = formatTime(message.createdAt);

  let foot: ReactNode = null;
  if (isResend && card.action?.state === "PENDING") {
    foot = (
      <>
        모두싸인에서 다시 보낸 뒤 누르세요
        <button
          type="button"
          className={PANEL_BTN_PRIMARY}
          disabled={!card.action.canExecute || isResending}
          onClick={() => onResend(message.messageId)}
        >
          재발송 알림 보내기
        </button>
      </>
    );
  } else if (isResend && card.action?.state === "DONE") {
    foot = join(
      card.action.doneAt
        ? `${formatMonthDayTime(card.action.doneAt)}에 알림을 보냄`
        : "알림을 보냄",
      card.action.doneByName
    );
  } else if (card.detail?.inquiryCheck) {
    foot = INQUIRY_CHECK_FOOT[card.detail.inquiryCheck.state];
  }

  return (
    <CardFrame
      title={card.title}
      right={
        <>
          {join(
            card.cardType === "OPERATOR_BROADCAST" && "전체 메시지",
            card.detail?.processedByName,
            time
          )}
          {props.readMark && <> · {props.readMark}</>}
        </>
      }
      lines={lines}
      link={link}
      foot={foot}
    >
      <Attachments items={message.attachments} className="mt-2" />
    </CardFrame>
  );
}

/** 요청 이름이 붙어 온 글 — 답하거나 관리 화면에서 처리하면 아래에 그 기록이 남는다 */
export function RequestCard(props: {
  request: MessageRequest;
  message: MessageItem;
  role: "BRAND" | "INFLUENCER";
  memberPath: string | null;
  /** 이 요청에 답변을 쓰는 중 */
  isAnswering: boolean;
  onAnswer: (() => void) | null;
}) {
  const { request, message, role, memberPath, isAnswering, onAnswer } = props;
  const { completion, targetType, targetId } = request;
  // 확인 완료로 뺀 요청에는 나중에라도 답할 수 있다
  const isDone = !!completion && completion.type !== "CONFIRMED";
  const target = join(request.targetName, request.targetNumber);
  const link = targetType ? REQUEST_TARGET_LINK[targetType] : null;
  const linkTo =
    link && targetId !== null ? `${link.path}/${targetId}` : memberPath;
  return (
    <CardFrame
      title={request.label}
      right={formatTime(message.createdAt)}
      lines={[
        target && <span className="text-sz-n-600">{target}</span>,
        message.content,
      ]}
      link={
        linkTo && (
          <PanelLink to={linkTo}>
            {link?.label ??
              (role === "BRAND" ? "브랜드 상세" : "인플루언서 상세")}
          </PanelLink>
        )
      }
      isOn={isAnswering}
      action={
        !isDone &&
        !isAnswering &&
        onAnswer && (
          <button
            type="button"
            className={`${PANEL_BTN} ml-auto`}
            onClick={onAnswer}
          >
            답변 쓰기
          </button>
        )
      }
      foot={
        isDone &&
        join(
          `${formatMonthDayTime(completion.completedAt)}에 ${completion.resultLabel ?? "답변함"}`,
          completion.operatorName
        )
      }
    >
      <Attachments items={message.attachments} className="mt-2" />
    </CardFrame>
  );
}
