import { ActionDialog } from "@/common/components/Dialog/ActionDialog";
import { useUnsavedText } from "@/common/hooks/useUnsavedText";
import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";

/**
 * 「저장하지 않은 내용」 확인(시안 08 · 09) — 고치던 글이 있을 때만 묻는다.
 *
 * - 화면 안에서 다른 줄 · 등록 · 검색으로 옮기는 일은 `guard(() => …)`로 감싼다.
 * - 메뉴처럼 다른 화면으로 가는 링크는 여기서 가로챈다.
 * - 새로 고침 · 창 닫기는 브라우저가 묻는다. 뒤로 가기는 라우터가 막는 길을 주지 않아 묻지 못한다.
 */
export function useLeaveGuard(isDirty: boolean): {
  guard: (action: () => void) => void;
  leaveDialog: ReactNode;
} {
  const navigate = useNavigate();
  const [pending, setPending] = useState<{ run: () => void } | null>(null);
  useUnsavedText(isDirty);

  useEffect(() => {
    if (!isDirty) return;
    const handleUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const handleClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey) return;
      if (event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a");
      if (!link || link.target === "_blank" || link.isContentEditable) return;
      if (link.origin !== window.location.origin) return;
      event.preventDefault();
      event.stopPropagation();
      const to = `${link.pathname}${link.search}${link.hash}`;
      setPending({ run: () => navigate(to) });
    };
    window.addEventListener("beforeunload", handleUnload);
    document.addEventListener("click", handleClick, true);
    return () => {
      window.removeEventListener("beforeunload", handleUnload);
      document.removeEventListener("click", handleClick, true);
    };
  }, [isDirty, navigate]);

  const guard = useCallback(
    (action: () => void) => {
      if (isDirty) setPending({ run: action });
      else action();
    },
    [isDirty]
  );

  return {
    guard,
    leaveDialog: pending && (
      <ActionDialog
        title="저장하지 않은 내용"
        confirmLabel="나가기"
        onClose={() => setPending(null)}
        onConfirm={() => {
          setPending(null);
          pending.run();
        }}
      >
        나가면 지금 쓴 내용이 사라집니다.
      </ActionDialog>
    ),
  };
}
