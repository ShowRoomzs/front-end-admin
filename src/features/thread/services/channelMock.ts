import { mockDelay } from "@/common/utils/devMock";
import dayjs from "dayjs";

/*
  운영팀 채널의 서버 대기 기능 — 개발 서버에서만 이 브라우저 안에서 돌아간다.
  자주 쓰는 답변(AJ-53) · 진행 중인 일(AJ-55).
*/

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

let quickReplies: Array<QuickReply> = [
  {
    id: 1,
    title: "계약 검토 기간",
    content:
      "계약은 검토를 요청하신 날부터 3영업일 내에 확인해요. 결과는 알림으로 알려 드려요.",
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

export const channelMock = {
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
