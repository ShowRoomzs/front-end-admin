import { mockDelay } from "@/common/utils/devMock";
import type { MessageItem, ParticipantType } from "@/features/thread/types";
import dayjs from "dayjs";

/*
  두 사람의 스레드 찾기(AJ-56)와 본 기록(AJ-48) — 서버 대기라 개발 서버에서만 쓴다.
*/

export interface ViewLog {
  at: string;
  by: string;
  reason: string;
}

export interface PairThread {
  id: number;
  brand: { id: number; name: string };
  influencer: { id: number; name: string };
  contractNumbers: Array<string>;
  groupBuys: Array<{ id: number; title: string; note: string }>;
  connectedOn: string;
  /** 연결이 끝난 날 — 이 날부터 1년 뒤 지운다 */
  endedOn: string | null;
}

const brandGlow = { id: 1, name: "글로우랩" };
const brandMood = { id: 2, name: "무드코스메틱" };
const harin = { id: 11, name: "하린 뷰티랩" };

const PAIRS: Array<PairThread> = [
  {
    id: 1,
    brand: brandMood,
    influencer: harin,
    contractNumbers: ["CTR-20260804-035"],
    groupBuys: [
      { id: 1, title: "여름 쿨링 미스트 공구", note: "해지 요청" },
      { id: 2, title: "선쿠션 리필 공구", note: "판매 중" },
    ],
    connectedOn: "2026-05-12",
    endedOn: null,
  },
  {
    id: 2,
    brand: brandGlow,
    influencer: harin,
    contractNumbers: ["CTR-20260502-008"],
    groupBuys: [{ id: 3, title: "봄 진정 토너 공구", note: "정산 확인 중" }],
    connectedOn: "2026-04-02",
    endedOn: null,
  },
  {
    id: 3,
    brand: brandGlow,
    influencer: { id: 12, name: "라온 뷰티노트" },
    contractNumbers: [],
    groupBuys: [],
    connectedOn: "2026-04-14",
    endedOn: "2026-08-06",
  },
];

const MESSAGES: Array<[ParticipantType, string, string]> = [
  [
    "SELLER",
    "2026-08-04T02:05:00Z",
    "여름 쿨링 미스트 공구 계약서 보냈습니다. 확인 부탁드려요.",
  ],
  [
    "CREATOR",
    "2026-08-04T04:12:00Z",
    "확인했어요. 릴스 촬영은 13일에 하면 되죠?",
  ],
  [
    "SELLER",
    "2026-08-13T00:15:00Z",
    "물류센터에서 출고가 늦어졌습니다. 14일에 도착할 것 같습니다.",
  ],
];

const logs: Record<string, Array<ViewLog>> = {
  "pair-3": [
    {
      at: "2026-08-05T05:22:00Z",
      by: "김운영",
      reason: "원고료(고정 지급) 확인",
    },
  ],
};

export const pairName = (pair: PairThread) =>
  `${pair.brand.name} · ${pair.influencer.name}`;

export const pairMock = {
  search: (keyword: string) =>
    mockDelay(
      PAIRS.filter((pair) =>
        [
          pair.brand.name,
          pair.influencer.name,
          ...pair.contractNumbers,
          ...pair.groupBuys.map((item) => item.title),
        ].some((text) => text.includes(keyword))
      )
    ),

  getRecent: () =>
    mockDelay(
      PAIRS.flatMap((pair) => {
        const last = logs[`pair-${pair.id}`]?.[0];
        return last ? [{ pair, last }] : [];
      }).sort((a, b) => b.last.at.localeCompare(a.last.at))
    ),

  getMessages: (pair: PairThread) =>
    mockDelay(
      MESSAGES.map(
        ([senderType, createdAt, content], index): MessageItem => ({
          messageId: index + 1,
          messageType: "TEXT",
          senderType,
          mine: false,
          senderName:
            senderType === "SELLER" ? pair.brand.name : pair.influencer.name,
          operatorName: null,
          autoNotice: false,
          content,
          attachments: [],
          card: null,
          request: null,
          replyTo: null,
          createdAt,
        })
      )
    ),

  getLogs: (key: string) => mockDelay([...(logs[key] ?? [])], 0),

  addLog: (key: string, reason: string) => {
    logs[key] = [
      { at: dayjs().toISOString(), by: "김운영", reason },
      ...(logs[key] ?? []),
    ];
    return mockDelay(undefined);
  },
};
