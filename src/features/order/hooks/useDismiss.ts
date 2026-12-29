import { useEffect, useRef } from "react";

/** 열린 작은 창을 바깥을 누르거나 Esc로 닫는다. 돌려준 ref는 버튼과 창을 함께 감싼 요소에 단다 */
export function useDismiss<E extends HTMLElement>(
  isOpen: boolean,
  onDismiss: () => void
) {
  const rootRef = useRef<E>(null);
  const dismissRef = useRef(onDismiss);
  useEffect(() => {
    dismissRef.current = onDismiss;
  });

  useEffect(() => {
    if (!isOpen) return;
    const handlePointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        dismissRef.current();
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismissRef.current();
    };
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  return rootRef;
}
