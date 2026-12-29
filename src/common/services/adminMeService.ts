import { apiInstance } from "@/common/lib/apiInstance";

/**
 * 운영자 내 정보 — `GET /v1/admin/me`(백엔드 `AdminMeResponse` · 어-16 · 5d6789ec). 탑바 표시용.
 * `name`은 처리자 표기(suspendedByName · verifiedByName 등)와 같은 값이고, 비어 있으면 서버가 「운영자」로 준다.
 */
export interface AdminMe {
  adminId: number;
  name: string;
  email: string | null;
  /** 권한 코드 — 지금은 ADMIN 하나 */
  role: string;
  /** 「관리자 권한」 */
  roleLabel: string | null;
}

export const adminMeService = {
  get: async () => {
    const { data } = await apiInstance.get<AdminMe>("/admin/me", {
      // 탑바 이름은 보조 표시라 실패해도 화면을 막지 않는다 — 토스트를 띄우지 않는다
      suppressErrorToast: true,
    });
    return data;
  },

  /** POST /v1/admin/auth/logout — 실패해도 부른 쪽이 쿠키를 지운다. 응답이 없을 때 붙잡혀 있지 않게 5초만 기다린다 */
  logout: async (refreshToken: string | undefined) => {
    await apiInstance.post(
      "/admin/auth/logout",
      { refreshToken },
      { suppressErrorToast: true, timeout: 5000 }
    );
  },
};
