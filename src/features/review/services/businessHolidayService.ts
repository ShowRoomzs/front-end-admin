import { apiInstance } from "@/common/lib/apiInstance";

/** 백엔드 CommonBusinessHolidayController — 주말이 아닌 쉬는 날(공휴일 · 임시공휴일) */
export interface BusinessHoliday {
  /** yyyy-MM-dd */
  date: string;
  name: string;
}

export const businessHolidayService = {
  /** GET /v1/common/business-holidays — 한 번에 최대 400일 */
  getHolidays: async (from: string, to: string) => {
    const { data } = await apiInstance.get<Array<BusinessHoliday>>(
      "/common/business-holidays",
      // 기한 표시에만 쓴다 — 실패하면 기한만 비우고 심사는 그대로 할 수 있어야 한다
      { params: { from, to }, suppressErrorToast: true }
    );
    return data;
  },
};
