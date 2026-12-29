import { ActionDialog } from "@/common/components/Dialog/ActionDialog";
import { FOCUS_RING_INSET } from "@/common/components/Panel/panelStyle";
import { useAdminMe } from "@/common/hooks/useAdminMe";
import { useLogout } from "@/common/hooks/useLogout";
import { hasUnsavedText } from "@/common/hooks/useUnsavedText";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

/** 받기 전 · 실패해도 로그아웃할 수 있어야 한다 */
const FALLBACK_NAME = "운영자";

/** 오른쪽 위 운영자 이름 → 이름 · 권한 · 이메일 · [로그아웃](시안 22 `.szopw`) */
export default function OperatorMenu() {
  const { data: me } = useAdminMe();
  const { logout, isLoggingOut } = useLogout();
  const [isOpen, setIsOpen] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRef = useRef<HTMLButtonElement>(null);
  const name = me?.name ?? FALLBACK_NAME;

  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [isOpen]);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && isOpen) {
      setIsOpen(false);
      buttonRef.current?.focus();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (isOpen) itemRef.current?.focus();
      else setIsOpen(true);
    }
  };

  const handleLogout = () => {
    setIsOpen(false);
    if (hasUnsavedText()) setIsAsking(true);
    else void logout();
  };

  return (
    <div
      ref={rootRef}
      className="relative -mr-2"
      onKeyDown={handleKeyDown}
      onBlur={(event) => {
        // Tab으로 메뉴를 벗어나면 닫는다
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setIsOpen(false);
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className={cn(
          "flex h-9 items-center gap-2 rounded-[6px] px-2 text-[13px] font-medium text-sz-n-900 hover:bg-sz-n-100",
          isOpen && "bg-sz-n-100",
          FOCUS_RING_INSET
        )}
      >
        <span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-sz-n-200 text-[11px] font-semibold text-sz-n-600">
          {name.charAt(0)}
        </span>
        {name}
        <svg
          viewBox="0 0 12 12"
          className={cn("size-3 text-sz-n-500", isOpen && "rotate-180")}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="m3 4.5 3 3 3-3" />
        </svg>
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 top-[42px] z-30 w-[232px] rounded-[8px] border border-sz-n-200 bg-white p-1.5 shadow-[var(--sz-shadow-popover)]"
        >
          <div className="mb-1.5 border-b border-sz-n-200 px-2.5 pb-3 pt-2.5 text-[12px] leading-[18px] text-sz-n-600 [overflow-wrap:anywhere]">
            <b className="mb-0.5 block text-[14px] font-semibold leading-5 text-sz-n-900">
              {name}
              {me?.roleLabel && (
                <small className="ml-1.5 text-[12px] font-normal text-sz-n-600">
                  {me.roleLabel}
                </small>
              )}
            </b>
            {me?.email}
          </div>
          <button
            ref={itemRef}
            autoFocus
            type="button"
            role="menuitem"
            disabled={isLoggingOut}
            onClick={handleLogout}
            className={cn(
              "block h-[34px] w-full rounded-[6px] px-2.5 text-left text-[13px] text-sz-n-900 hover:bg-sz-n-100",
              FOCUS_RING_INSET
            )}
          >
            로그아웃
          </button>
        </div>
      )}

      {isAsking && (
        <ActionDialog
          title="로그아웃"
          confirmLabel="로그아웃"
          width={400}
          isSubmitting={isLoggingOut}
          onClose={() => setIsAsking(false)}
          onConfirm={() => void logout()}
        >
          쓰던 글이 저장되지 않았습니다. 로그아웃하면 사라집니다.
        </ActionDialog>
      )}
    </div>
  );
}
