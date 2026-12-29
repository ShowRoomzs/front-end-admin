import logo from "@/common/assets/logo.svg";
import { FOCUS_RING_INSET } from "@/common/components/Panel/panelStyle";
import type { MenuCount, MenuGroup } from "@/common/types/menu";
import { cn } from "@/lib/utils";
import { Link, useLocation } from "react-router-dom";
import { SIDEBAR_WIDTH } from "./config";

interface SidebarProps {
  menu: Array<MenuGroup>;
  /** 메뉴 `id` → 숫자. 없거나 0이면 그리지 않는다 */
  counts: Partial<Record<string, MenuCount>>;
}

/** 상세 화면(`/market/registration/12`)에서도 그 메뉴가 고른 것으로 보인다 */
function isInMenu(path: string, pathname: string) {
  return path === "/"
    ? pathname === "/"
    : pathname === path || pathname.startsWith(`${path}/`);
}

function CountText(props: { value: MenuCount; isOn: boolean }) {
  const { value, isOn } = props;
  const text = value.count.toLocaleString();
  if (!value.isUrgent) {
    return (
      <span
        className={cn(
          "text-[12px] font-medium tabular-nums",
          isOn ? "text-white" : "text-sz-n-600"
        )}
      >
        {text}
      </span>
    );
  }
  return (
    <span
      className={cn(
        "-mr-[5px] h-[18px] min-w-[18px] rounded-[9px] px-[5px] text-center text-[11px] font-semibold leading-[18px] tabular-nums",
        // 파란 바탕 위에 빨강을 얹으면 둘 다 읽히지 않는다
        isOn ? "bg-white text-sz-accent-600" : "bg-sz-danger-text text-white"
      )}
    >
      {text}
    </span>
  );
}

/**
 * 어드민 왼쪽 메뉴(시안 22 `.sznav` · DS 5장) — 접지 않는 23줄.
 * 화면이 낮으면 메뉴만 따로 내려가고, 셸이 화면을 옮겨도 그대로 있어 내린 위치도 남는다.
 */
export default function Sidebar(props: SidebarProps) {
  const { menu, counts } = props;
  const { pathname } = useLocation();

  return (
    <aside
      className="flex shrink-0 flex-col border-r border-sz-n-200 bg-sz-n-100"
      style={{ width: SIDEBAR_WIDTH }}
    >
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-sz-n-200 px-4">
        <Link to="/" aria-label="홈으로">
          <img src={logo} alt="SHOWROOMZ" className="h-3.5" />
        </Link>
        <span className="ml-0.5 border-l border-sz-n-300 pl-2 text-[11px] font-medium text-sz-n-500">
          어드민
        </span>
      </div>

      <nav
        aria-label="메뉴"
        className="min-h-0 flex-1 overflow-y-auto px-2 pb-3 pt-1.5"
      >
        {menu.map((group) => (
          <div key={group.id}>
            {group.label && (
              <h2 className="mx-0.5 mt-2 border-t border-sz-n-300 px-2 pb-1 pt-2.5 text-[12px] font-semibold leading-[18px] text-sz-n-900">
                {group.label}
              </h2>
            )}
            {group.items.map((item) => {
              const isOn = isInMenu(item.path, pathname);
              const count = counts[item.id];
              return (
                <Link
                  key={item.id}
                  to={item.path}
                  aria-current={isOn ? "page" : undefined}
                  className={cn(
                    "flex h-7 items-center gap-2.5 rounded-[6px] pr-2.5 text-[13px]",
                    FOCUS_RING_INSET,
                    group.label ? "pl-5" : "pl-2.5 font-semibold",
                    isOn
                      ? "bg-sz-accent-500 text-white"
                      : cn(
                          "hover:bg-sz-n-200",
                          group.label ? "text-sz-n-600" : "text-sz-n-900"
                        ),
                    isOn && group.label && "font-medium"
                  )}
                >
                  <span className="flex-1">{item.label}</span>
                  {count && count.count > 0 && (
                    <CountText value={count} isOn={isOn} />
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
