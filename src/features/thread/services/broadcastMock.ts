import { mockDelay } from "@/common/utils/devMock";
import dayjs from "dayjs";

/*
  전체 메시지 — 서버 대기(AJ-52). 개발 서버에서만 이 브라우저 안에서 돌아가고 실제로 보내지 않는다.
*/

export type RecipientKind = "BRAND" | "INFLUENCER";

export interface Recipient {
  id: string;
  kind: RecipientKind;
  name: string;
  managerName: string;
  phone: string;
  isSelling: boolean;
}

export interface Broadcast {
  id: number;
  title: string;
  content: string;
  files: Array<string>;
  sentAt: string;
  sentBy: string;
  readers: Array<Recipient>;
  nonReaders: Array<Recipient>;
}

const create = (
  kind: RecipientKind,
  name: string,
  managerName: string,
  phone: string,
  isSelling = true
): Recipient => ({
  id: `${kind}-${name}`,
  kind,
  name,
  managerName,
  phone,
  isSelling,
});

const RECIPIENTS: Array<Recipient> = [
  create("BRAND", "글로우랩", "이서연", "010-0000-0001"),
  create("BRAND", "담은주방", "박지훈", "010-0000-0002", false),
  create("BRAND", "데일리랩", "오세림", "010-0000-0003"),
  create("BRAND", "포근홈", "최유진", "010-0000-0004", false),
  create("BRAND", "퓨어랩", "한예진", "010-0000-0005"),
  create("INFLUENCER", "다은의 화장대", "정다은", "010-0000-0006"),
  create("INFLUENCER", "소연 쇼룸", "김소연", "010-0000-0007"),
  create("INFLUENCER", "수아 홈데코", "최수아", "010-0000-0008", false),
];

const isUnread = (recipient: Recipient) =>
  ["담은주방", "포근홈", "수아 홈데코"].includes(recipient.name);

let broadcasts: Array<Broadcast> = [
  {
    id: 2,
    title: "8월 20일(목) 새벽 서비스 점검 안내",
    content:
      "8월 20일(목) 02:00부터 04:00까지 서비스를 점검해요. 이 시간에는 파트너센터와 쇼룸 스튜디오, 소비자 앱을 쓸 수 없어요.\n\n점검이 종료되면 바로 다시 열려요.",
    files: [],
    sentAt: dayjs().subtract(2, "day").toISOString(),
    sentBy: "김운영",
    readers: RECIPIENTS.filter((item) => !isUnread(item)),
    nonReaders: RECIPIENTS.filter(isUnread),
  },
  {
    id: 1,
    title: "유료 광고 표시는 본문 첫 줄에 적어 주세요",
    content:
      "인스타그램 게시물과 릴스에는 유료 광고 표시를 본문 첫 줄에 적어 주세요. 「더 보기」를 눌러야 보이면 표시하지 않은 것으로 봐요.",
    files: ["유료광고표시_예시.pdf"],
    sentAt: dayjs().subtract(7, "day").toISOString(),
    sentBy: "김운영",
    readers: RECIPIENTS.filter((item) => item.kind === "INFLUENCER"),
    nonReaders: [],
  },
];

export const broadcastMock = {
  getList: () => mockDelay(broadcasts),
  getRecipients: () => mockDelay(RECIPIENTS),
  send: (input: {
    title: string;
    content: string;
    files: Array<string>;
    recipientIds: Array<string>;
  }) => {
    const id = Date.now();
    broadcasts = [
      {
        id,
        title: input.title,
        content: input.content,
        files: input.files,
        sentAt: dayjs().toISOString(),
        sentBy: "김운영",
        readers: [],
        nonReaders: RECIPIENTS.filter((item) =>
          input.recipientIds.includes(item.id)
        ),
      },
      ...broadcasts,
    ];
    return mockDelay(id);
  },
};
