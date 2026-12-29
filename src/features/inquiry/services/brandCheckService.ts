import {
  ApiNotReadyError,
  DEV_MOCK_ENABLED,
  mockDelay,
} from "@/common/utils/devMock";

/*
  브랜드 확인 요청(AJ-28) — 서버에 아직 없다. 개발 서버에서만 이 파일이 흉내 내고,
  배포본에서는 버튼이 「준비 중」으로 꺼져 있다. API가 생기면 함수 본문만 바꾼다.
*/

export const BRAND_CHECK_ENABLED = DEV_MOCK_ENABLED;

export interface BrandCheckMessage {
  content: string;
  /** 「김운영」 · 「데일리랩 오세림」 */
  authorName: string;
  sentAt: string;
}

export interface BrandCheck {
  brandName: string;
  request: BrandCheckMessage;
  /** 브랜드의 답 — 운영자만 본다 */
  reply: BrandCheckMessage | null;
}

export interface BrandCheckRequest {
  marketId: number;
  brandName: string;
  content: string;
  operatorName: string;
}

const devStore = new Map<number, BrandCheck>();

export const brandCheckService = {
  get: (inquiryId: number): Promise<BrandCheck | null> =>
    DEV_MOCK_ENABLED
      ? mockDelay(devStore.get(inquiryId) ?? null, 50)
      : Promise.resolve(null),

  request: async (inquiryId: number, data: BrandCheckRequest) => {
    if (!DEV_MOCK_ENABLED) throw new ApiNotReadyError("브랜드 확인 요청");
    const { brandName, content, operatorName } = data;
    devStore.set(inquiryId, {
      brandName,
      request: {
        content,
        authorName: operatorName,
        sentAt: new Date().toISOString(),
      },
      reply: null,
    });
    await mockDelay(null);
  },
};
