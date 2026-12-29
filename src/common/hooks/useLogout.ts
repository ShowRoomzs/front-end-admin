import { COOKIE_NAME } from "@/common/constants";
import { useCookie } from "@/common/hooks/useCookie";
import { cookie, removeAuthCookie } from "@/common/lib/cookie";
import { queryClient } from "@/common/lib/queryClient";
import { adminMeService } from "@/common/services/adminMeService";
import { clearAllDrafts } from "@/common/utils/draftStorage";
import { clearRecentOrders } from "@/features/order/utils/recentOrders";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

/** 서버 로그아웃 → 쿠키 2개와 받아 둔 데이터를 지우고 로그인 화면으로. 서버가 실패해도 쿠키는 지운다(AJ-61) */
export function useLogout() {
  const navigate = useNavigate();
  const [, , removeAccessToken] = useCookie(COOKIE_NAME.ACCESS_TOKEN);
  const [, , removeRefreshToken] = useCookie(COOKIE_NAME.REFRESH_TOKEN);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const logout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    const refreshToken = cookie.get(COOKIE_NAME.REFRESH_TOKEN);
    await adminMeService.logout(refreshToken).catch(() => undefined);
    clearRecentOrders();
    // 상위 경로에 남은 사본까지 지운 뒤, 앱이 로그인 화면으로 바뀌게 훅으로도 지운다
    removeAuthCookie(COOKIE_NAME.ACCESS_TOKEN);
    removeAuthCookie(COOKIE_NAME.REFRESH_TOKEN);
    removeAccessToken();
    removeRefreshToken();
    clearAllDrafts();
    queryClient.clear();
    navigate("/login", { replace: true });
  };

  return { logout, isLoggingOut };
}
