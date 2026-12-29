import type {
  AdminHomeScheduleItem,
  HomeSales,
  OnSaleCounts,
  ScheduleKind,
  ScheduleStatus,
} from "@/features/home/types";
import type { Dayjs } from "dayjs";

/*
  서버가 아직 내려 주지 않는 값의 예시 — 개발 모드에서만 쓴다. 배포본에서는 모두 null이라 화면이 「준비 중」으로 그린다.
  AI-18(기간 일정) · AI-19(일정 상태) · AI-20(이번 달 · 14일 거래액) · AI-21(판매 수량)이 나오면 이 파일을 지운다.
*/

const DAY_AMOUNTS = [
  4160500, 2268200, 2057500, 4926900, 4687100, 4115300, 4129900, 3514500,
  2537100, 4624100, 3324300, 2229300, 1214800,
];

export function getHomeSalesMock(
  today: Dayjs,
  todayAmount: number
): HomeSales | null {
  if (!import.meta.env.DEV) return null;
  const amounts = [...DAY_AMOUNTS, todayAmount];
  return {
    monthTotal: 60664200,
    days: amounts.map((amount, index) => ({
      date: today
        .subtract(amounts.length - 1 - index, "day")
        .format("YYYY-MM-DD"),
      amount,
    })),
  };
}

export const getOnSaleCountsMock: ((index: number) => OnSaleCounts) | null =
  import.meta.env.DEV
    ? (index) => ({
        soldQuantity: [98, 224, 69, 21, 0][index % 5],
        minQuantity: [100, 200, 150, 150, 80][index % 5],
        todayOrders: [11, 11, 7, 19, 0][index % 5],
      })
    : null;

type Sample = [
  offset: number,
  clock: string,
  kind: ScheduleKind,
  title: string,
  detail: string,
  status: ScheduleStatus,
];

const DONE = { text: "완료" };
const PLANNED = { text: "예정" };

const SAMPLES: Array<Sample> = [
  [
    -10,
    "10:00",
    "GROUP_BUY_OPEN",
    "공구 오픈 · 콜라겐 앰플 공구",
    "글로우랩 × 예린 뷰티",
    DONE,
  ],
  [
    -10,
    "23:59",
    "GROUP_BUY_END",
    "공구 종료 · 비건 립밤 공구",
    "벨라코스 × 소연 쇼룸",
    DONE,
  ],
  [-9, "10:00", "SETTLEMENT_PAYOUT", "정산 지급 2건", "합계 8,204,100원", DONE],
  [
    -9,
    "23:59",
    "SETTLEMENT_REVIEW_DUE",
    "정산 확인 마감 · STL-0004",
    "벨라코스 × 소연 쇼룸",
    { text: "확정" },
  ],
  [
    -7,
    "10:00",
    "GROUP_BUY_OPEN",
    "공구 오픈 · 무드 립 틴트 공구",
    "무드코스메틱 × 다은의 화장대",
    { text: "열리지 않음", tone: "danger" },
  ],
  [
    -3,
    "10:00",
    "SETTLEMENT_PAYOUT",
    "정산 지급 1건",
    "합계 20,054,373원",
    { text: "1건 실패", tone: "danger" },
  ],
  [
    -3,
    "23:59",
    "GROUP_BUY_END",
    "공구 종료 · 장벽 크림 앵콜 공구",
    "글로우랩 × 다은의 화장대",
    DONE,
  ],
  [
    -2,
    "23:59",
    "ADJUSTMENT_DEADLINE",
    "조정 협의 기한 · STL-0005",
    "데일리랩 × 지우 코스메틱",
    DONE,
  ],
  [
    1,
    "10:00",
    "ADMIN_SUSPENSION_EXECUTE",
    "직권 중단 집행 예정 · 다이어트 젤리 공구",
    "퓨어랩 × 하린 뷰티랩",
    PLANNED,
  ],
  [
    2,
    "10:00",
    "GROUP_BUY_OPEN",
    "공구 오픈 · 속보습 크림 공구",
    "글로우랩 × 하린 뷰티랩",
    PLANNED,
  ],
  [
    2,
    "23:59",
    "GROUP_BUY_END",
    "공구 종료 · 글로우 크림 앵콜 공구",
    "글로우랩 × 예린 뷰티",
    PLANNED,
  ],
  [
    4,
    "10:00",
    "GROUP_BUY_OPEN",
    "공구 오픈 · 수분 진정 토너 공구",
    "글로우랩 × 예린 뷰티",
    PLANNED,
  ],
  [
    4,
    "10:00",
    "GROUP_BUY_OPEN",
    "공구 오픈 · 비타민 앰플 공구",
    "무드코스메틱 × 다은의 화장대",
    PLANNED,
  ],
  [
    4,
    "10:00",
    "GROUP_BUY_OPEN",
    "공구 오픈 · 데일리 클렌징 밀크 공구",
    "데일리랩 × 지우 코스메틱",
    PLANNED,
  ],
  [
    4,
    "10:00",
    "SETTLEMENT_PAYOUT",
    "정산 지급 2건",
    "합계 7,137,550원",
    PLANNED,
  ],
  [
    4,
    "23:59",
    "GROUP_BUY_END",
    "공구 종료 · 콜라겐 크림 공구",
    "무드코스메틱 × 다은의 화장대",
    PLANNED,
  ],
  [
    4,
    "23:59",
    "CONTRACT_SIGN_DUE",
    "계약 서명 · 나이트 크림 공구",
    "데일리랩 × 지우 코스메틱",
    { text: "2명 남음" },
  ],
  [
    4,
    "23:59",
    "SETTLEMENT_REVIEW_DUE",
    "정산 확인 마감 · STL-0021",
    "벨라코스 × 소연 쇼룸",
    PLANNED,
  ],
  [
    4,
    "23:59",
    "ADJUSTMENT_DEADLINE",
    "조정 협의 기한 · STL-0009",
    "무드코스메틱 × 다은의 화장대",
    { text: "협의 중" },
  ],
  [
    14,
    "23:59",
    "TAX_INVOICE_DUE",
    "수수료 세금계산서 발행",
    "브랜드 3곳",
    { text: "3건 남음" },
  ],
];

const TODAY_STATUS: Partial<Record<ScheduleKind, ScheduleStatus>> = {
  GROUP_BUY_OPEN: DONE,
  SETTLEMENT_PAYOUT: DONE,
  GROUP_BUY_END: { text: "98개 판매" },
  SETTLEMENT_REVIEW_DUE: PLANNED,
  ADJUSTMENT_DEADLINE: { text: "협의 중" },
  ADMIN_SUSPENSION_EXECUTE: { text: "집행 필요", tone: "warn" },
};

/** 달력 한 화면의 일정 — 오늘은 서버 값에 상태만 붙인다. 배포본에서는 null */
export function getHomeScheduleMock(
  days: Array<Dayjs>,
  today: Dayjs,
  todayItems: Array<AdminHomeScheduleItem>
): Array<AdminHomeScheduleItem> | null {
  if (!import.meta.env.DEV) return null;
  const from = days[0];
  const to = days[days.length - 1];
  const samples = SAMPLES.flatMap(
    ([offset, clock, kind, title, detail, status]) => {
      const date = today.add(offset, "day");
      if (date.isBefore(from) || date.isAfter(to)) return [];
      const [hour, minute] = clock.split(":").map(Number);
      return {
        time: date.hour(hour).minute(minute).toISOString(),
        kind,
        title,
        detail,
        status,
        target: { type: "QUEUE", id: null, filter: null },
      };
    }
  );
  return [
    ...samples,
    ...todayItems.map((item) => ({
      ...item,
      status: item.status ?? TODAY_STATUS[item.kind as ScheduleKind],
    })),
  ];
}
