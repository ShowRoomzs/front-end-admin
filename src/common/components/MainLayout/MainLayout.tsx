import OperatorMenu from "@/common/components/MainLayout/OperatorMenu";
import { useMenuCounts } from "@/common/components/MainLayout/useMenuCounts";
import Sidebar from "@/common/components/Sidebar/Sidebar";
import { ADMIN_MENU } from "@/common/constants";
import { useTrackTextareas } from "@/common/hooks/useUnsavedText";
import { Outlet, useLocation } from "react-router-dom";

/** 셸이 제목을 그려 주는 화면 — 메뉴의 `isTitleInShell`과, 메뉴에서 뺐지만 주소로 열리는 화면 */
const SHELL_TITLES = new Map<string, string>([
  ...ADMIN_MENU.flatMap((group) => group.items)
    .filter((item) => item.isTitleInShell)
    .map((item) => [item.path, item.label] as const),
  // 주문 관리의 「처리할 일」로 합쳐진다(AH-18). 새 화면이 들어오면 화면과 함께 지운다
  ["/order/exception", "예외 관리"],
]);

/**
 * 어드민 셸(시안 22) — 왼쪽 메뉴 240 · 위쪽 줄 56(오른쪽 끝 운영자 이름만) · 본문 안쪽 24.
 * 화면 제목은 화면이 `PageTitleBar` · `DetailTitleBar`로 그린다.
 */
export default function MainLayout() {
  const { pathname } = useLocation();
  const counts = useMenuCounts();
  useTrackTextareas();
  const title = SHELL_TITLES.get(pathname);

  return (
    <div className="flex h-screen bg-sz-n-50">
      <Sidebar menu={ADMIN_MENU} counts={counts} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-end border-b border-sz-n-200 bg-white px-6">
          <OperatorMenu />
        </header>
        <main className="flex min-h-0 flex-1 flex-col overflow-auto p-6">
          {title && (
            <h1 className="mb-3.5 shrink-0 text-[20px] font-semibold leading-8 tracking-[-0.01em] text-sz-n-900">
              {title}
            </h1>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
