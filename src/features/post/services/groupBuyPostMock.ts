import { DEV_MOCK_ENABLED, mockDelay } from "@/common/utils/devMock";
import type { AdminPostDetail, AdminPostListItem } from "@/features/post/types";
import dayjs from "dayjs";

/*
  공구 게시물 — 게시물 API가 아직 일반 게시물만 내려 준다(AJ-38 · AJ-39).
  개발 서버에서만 시안의 게시물 세 개를 보여 주고, 배포본에서는 목록이 비어 있다.
*/

/** 서버 번호와 겹치지 않는 목업 번호 */
const FIRST_ID = 9_000_001;
export const isGroupBuyMock = (postId: number) =>
  DEV_MOCK_ENABLED && postId >= FIRST_ID;

const ago = (days: number, hours = 0) =>
  dayjs().subtract(days, "day").subtract(hours, "hour").toISOString();

const IMAGE = `data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 60'><rect width='60' height='60' fill='#E9DDEB'/><rect x='23' y='22' width='14' height='28' rx='3' fill='#C58BB0'/><rect x='26' y='14' width='8' height='8' fill='#E6C9DC'/></svg>"
)}`;

function create(
  order: number,
  title: string,
  brandName: string,
  productName: string,
  price: number
): AdminPostDetail {
  return {
    postId: FIRST_ID + order,
    postNo: `POST-${FIRST_ID + order}`,
    monitoringStatus: "PUBLISHED",
    monitoringStatusLabel: "",
    status: "PUBLISHED",
    content:
      "자기 전에 한 번만 발라도 다음 날 화장이 덜 들떴어요. 향이 거의 없어서 예민한 날에도 손이 가요.",
    aspectRatio: 1,
    aspectRatioLabel: null,
    publishedAt: ago(6 + order),
    editedAt: null,
    deletedAt: null,
    deleteReason: null,
    purgeAt: null,
    author: {
      showroomId: 2,
      showroomName: "다은의 화장대",
      userId: 2,
      profileImageUrl: null,
      followerCount: 0,
      suspensionCount: 2,
      sanctionDeleteCount: 1,
    },
    images: [
      {
        imageId: 1,
        sortOrder: 1,
        imageUrl: IMAGE,
        originalUrl: IMAGE,
        fileName: null,
        width: null,
        height: null,
        fileSize: null,
        uploadedAt: null,
        reportFlagged: false,
        reportFlaggedAt: null,
        reportFlaggedByName: null,
      },
    ],
    metrics: {
      impressions: 1720,
      likes: 88,
      likeRate: null,
      showroomVisits: 0,
      follows: 0,
      frozenAt: null,
    },
    reports: null,
    suspensions: [],
    appeal: null,
    deletion: null,
    timeline: [],
    navigation: null,
    policy: null,
    groupBuy: {
      groupBuyId: order + 1,
      groupBuyName: title.replace(/^.*, /, "").replace(/^.*글로우/, "글로우"),
      brandId: 1,
      brandName,
      statusLabel: "판매 중",
      orderCount: 33 + order,
      title,
      productName,
      price,
      regularPrice: price + 11_000,
      startAt: ago(6 + order),
      endAt: ago(-7),
      editedAfterHideAt: null,
    },
  };
}

function createPosts(): Array<AdminPostDetail> {
  const reported = create(
    0,
    "자기 전에 바르는 글로우 세럼 공구",
    "글로우랩",
    "글로우 세럼 30ml",
    45_000
  );
  reported.monitoringStatus = "REPORTED";
  reported.reports = {
    pendingCount: 2,
    totalCount: 2,
    firstPendingAt: ago(1),
    countsByReason: [
      {
        reasonCode: "MISLEADING_INFO",
        reasonLabel: "허위 · 과장 정보",
        count: 2,
      },
    ],
    items: [
      ["한 번만 발라도 화장이 안 뜬다는 건 과장 같아요.", "이서준", 24],
      ["향이 거의 없다고 했는데 받아 보니 향이 꽤 나요.", "문가영", 6],
    ].map(([reasonDetail, name, hours], index) => ({
      reportId: index + 1,
      reasonCode: "MISLEADING_INFO",
      reasonLabel: "허위 · 과장 정보",
      reasonDetail: String(reasonDetail),
      status: "PENDING" as const,
      reportedAt: ago(0, Number(hours)),
      reporterUserId: index + 10,
      reporterMaskedName: String(name),
      handledAt: null,
      handledByName: null,
    })),
  };
  const hidden = create(
    1,
    "하루 끝, 가볍게 지우는 클렌징 오일 공구",
    "퓨어랩",
    "클렌징 오일 200ml",
    24_000
  );
  hide(
    hidden,
    "표시광고법 위반 문구 · 효과 단정",
    "효과를 단정하는 표현입니다."
  );
  if (hidden.groupBuy) hidden.groupBuy.editedAfterHideAt = ago(0, 4);
  const live = create(
    2,
    "아침마다 두 방울, 비타민 C 세럼 공구",
    "글로우랩",
    "비타민 C 세럼 30ml",
    38_000
  );
  return [reported, hidden, live];
}

function closeReports(post: AdminPostDetail, isAccepted: boolean) {
  const at = dayjs().toISOString();
  post.reports?.items.forEach((report) => {
    report.status = isAccepted ? "ACCEPTED" : "DISMISSED";
    report.handledAt = at;
    report.handledByName = "김운영";
  });
  if (post.reports) post.reports.pendingCount = 0;
}

function hide(post: AdminPostDetail, reason: string, detail: string) {
  const at = dayjs().toISOString();
  closeReports(post, true);
  post.status = "SUSPENDED";
  post.monitoringStatus = "SUSPENDED";
  post.suspensions = [
    {
      suspensionId: post.postId,
      open: true,
      reasonCode: "",
      reasonLabel: reason,
      reasonDetail: detail,
      policyClauseCode: null,
      policyRef: null,
      suspendedAt: at,
      suspendedBy: 1,
      suspendedByName: "김운영",
      appealDeadline: null,
      deadlinePaused: false,
      resolution: null,
      resolvedAt: null,
      resolvedByName: null,
      notifiedAt: null,
      notificationDelivered: null,
    },
  ];
}

const posts = DEV_MOCK_ENABLED ? createPosts() : [];
const find = (postId: number) => {
  const post = posts.find((item) => item.postId === postId);
  if (!post) throw new Error("없는 게시물입니다.");
  return post;
};

export const groupBuyPostMock = {
  getList: () =>
    mockDelay(
      posts.map((post): AdminPostListItem => ({
        postId: post.postId,
        postNo: post.postNo,
        monitoringStatus: post.monitoringStatus,
        monitoringStatusLabel: "",
        status: post.status,
        showroomId: 2,
        showroomName: "다은의 화장대",
        thumbnailUrl: IMAGE,
        contentPreview: post.content,
        imageCount: 1,
        publishedAt: post.publishedAt,
        editedAt: null,
        editedAfterFirstReport: false,
        reportCount: post.reports?.totalCount ?? 0,
        pendingReportCount: post.reports?.pendingCount ?? 0,
        appealDeadline: null,
        reviewDueAt: null,
        deletedAt: null,
        deleteReason: null,
        purgeAt: null,
        groupBuy: { title: post.groupBuy?.title ?? "" },
      }))
    ),
  getDetail: (postId: number) => mockDelay(find(postId)),
  hide: (postId: number, reason: string, detail: string) => {
    hide(find(postId), reason, detail);
    return mockDelay(undefined);
  },
  closeReports: (postId: number) => {
    const post = find(postId);
    closeReports(post, false);
    post.monitoringStatus = "PUBLISHED";
    return mockDelay(undefined);
  },
};
