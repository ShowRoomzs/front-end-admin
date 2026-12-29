import { DEV_MOCK_ENABLED, mockDelay } from "@/common/utils/devMock";
import type {
  ChannelListItem,
  MessageItem,
  ReplyTarget,
} from "@/features/thread/types";
import { operatorLabel } from "@/features/thread/utils/format";
import dayjs from "dayjs";

/*
  운영팀 채널의 서버 대기 기능 — 개발 서버에서만 이 브라우저 안에서 돌아간다.
  확인 완료(AJ-50) · 요청에 붙는 답변(AJ-51) · 자주 쓰는 답변(AJ-53) · 진행 중인 일(AJ-55).
*/

export interface ChannelAnswer {
  requestTitle: string;
  answeredAt: string;
  answeredBy: string;
}

export interface QuickReply {
  id: number;
  title: string;
  content: string;
}

export interface WorkItem {
  title: string;
  to: string;
  note: string;
}

export interface ChannelExtras {
  /** 확인 완료한 때의 마지막 메시지 시각 — 그 뒤에 새 글이 오면 다시 답할 것이 된다 */
  confirmed: Record<number, string>;
  /** 요청 메시지 번호 → 답변 */
  answers: Record<number, ChannelAnswer>;
  /** 답변 메시지 번호 → 요청 이름 */
  replies: Record<number, string>;
}

const extras: ChannelExtras = { confirmed: {}, answers: {}, replies: {} };

let quickReplies: Array<QuickReply> = [
  {
    id: 1,
    title: "계약 검토 기간",
    content:
      "계약은 검토를 요청하신 날부터 3영업일 안에 확인해요. 결과는 알림으로 알려 드려요.",
  },
  {
    id: 2,
    title: "서명 안내를 못 받았을 때",
    content:
      "계약 상세의 [서명 안내 다시 받기]를 누르시면 다시 보내 드려요. 스팸함도 함께 확인해 주세요.",
  },
  {
    id: 3,
    title: "파일이 흐릴 때",
    content:
      "올려 주신 파일이 흐려서 글자가 안 보여요. 선명한 파일을 여기에 다시 올려 주세요.",
  },
];

/** 파트너센터 · 스튜디오가 첫 줄에 적어 보내는 요청 이름(AJ-51의 14종 가운데 화면에서 오는 것) */
const REQUEST_LINE = /^\[([^\]\n]{2,30})\]\s*/;

/** 목록에는 마지막 글이 안내 카드인지가 없어 카드 제목으로 가린다(서버 대기 AJ-50) */
const NOTICE_TITLES = [
  "이용 정지",
  "이용 정지 해제",
  "운영팀 계약 취소",
  "계약 해지 처리됨",
  "계약 해지 동의 확인",
  "계약 취소 동의 확인",
  "공구 중단 예고",
];

export const channelMock = {
  /** 「답할 것」인지 — 배포본은 가릴 수 없어 null */
  isWaiting: (item: ChannelListItem, state: ChannelExtras | undefined) => {
    if (!DEV_MOCK_ENABLED) return null;
    return (
      item.writable &&
      !item.lastMessageByOperator &&
      !NOTICE_TITLES.includes(item.lastMessagePreview ?? "") &&
      state?.confirmed[item.threadId] !== item.lastMessageAt
    );
  },

  /** 개발 서버에서만 「[계약 문의]」로 시작하는 글을 요청 카드로 보여 준다. 배포본은 글자 그대로 */
  parseRequest: (message: MessageItem) => {
    if (!DEV_MOCK_ENABLED || message.senderType === "ADMIN") return null;
    const matched = message.content?.match(REQUEST_LINE);
    if (!matched) return null;
    return {
      title: matched[1],
      text: message.content?.slice(matched[0].length) ?? "",
    };
  },

  getExtras: () => mockDelay(structuredClone(extras), 0),

  addReply: (reply: ReplyTarget, sent: MessageItem) => {
    if (!DEV_MOCK_ENABLED) return;
    extras.answers[reply.messageId] = {
      requestTitle: reply.title,
      answeredAt: sent.createdAt,
      answeredBy: operatorLabel(sent.operatorName),
    };
    extras.replies[sent.messageId] = reply.title;
  },

  setConfirmed: (threadId: number, lastMessageAt: string | null) => {
    if (lastMessageAt === null) delete extras.confirmed[threadId];
    else extras.confirmed[threadId] = lastMessageAt;
    return mockDelay(undefined);
  },

  getQuickReplies: () =>
    mockDelay(
      [...quickReplies].sort((a, b) => a.title.localeCompare(b.title, "ko"))
    ),

  saveQuickReply: (input: Omit<QuickReply, "id"> & { id: number | null }) => {
    const id = input.id ?? Date.now();
    quickReplies = [
      ...quickReplies.filter((item) => item.id !== id),
      { ...input, id },
    ];
    return mockDelay(undefined);
  },

  deleteQuickReply: (id: number) => {
    quickReplies = quickReplies.filter((item) => item.id !== id);
    return mockDelay(undefined);
  },

  getWorks: () => {
    const day = (after: number) =>
      dayjs().add(after, "day").format("MM.DD") + "까지";
    const works: Array<{ title: string; items: Array<WorkItem> }> = [
      {
        title: "계약",
        items: [
          {
            title: "가을 리페어 크림 공구",
            to: "/contract/1",
            note: `예린 뷰티 · 검토 대기 · ${day(3)}`,
          },
          {
            title: "앰플 리필 공구",
            to: "/contract/2",
            note: "예린 뷰티 · 검토 반려",
          },
        ],
      },
      {
        title: "공구",
        items: [
          {
            title: "글로우 세럼 공구",
            to: "/group-buy/1",
            note: `다은의 화장대 · 판매 중 · ${day(7)}`,
          },
        ],
      },
      {
        title: "정산",
        items: [
          {
            title: "봄 진정 토너 공구",
            to: "/settlement/group-buy/1",
            note: "하린 뷰티랩 · 정산 확인 중",
          },
        ],
      },
    ];
    return mockDelay(works);
  },
};
