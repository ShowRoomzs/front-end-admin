import { useEffect } from "react";

/*
  쓰던 글이 있는지(AJ-61) — 로그아웃할 때 한 번 묻는 데 쓴다.
  여러 줄 입력칸은 초점이 들어온 순간의 글과 비교해 저절로 알아낸다.
  본문 편집기 · 여러 칸 양식처럼 입력칸 하나로 알 수 없는 화면은 `useUnsavedText(isDirty)`로 알린다.
*/

const initialTexts = new WeakMap<HTMLTextAreaElement, string>();
const dirtyForms = new Set<symbol>();

function rememberText(event: FocusEvent) {
  const target = event.target;
  if (target instanceof HTMLTextAreaElement && !initialTexts.has(target)) {
    initialTexts.set(target, target.value);
  }
}

/** 셸이 한 번만 건다 */
export function useTrackTextareas() {
  useEffect(() => {
    document.addEventListener("focusin", rememberText);
    return () => document.removeEventListener("focusin", rememberText);
  }, []);
}

/** 화면이 저장하지 않은 글을 들고 있음을 알린다 */
export function useUnsavedText(isDirty: boolean) {
  useEffect(() => {
    if (!isDirty) return;
    const key = Symbol("unsaved");
    dirtyForms.add(key);
    return () => {
      dirtyForms.delete(key);
    };
  }, [isDirty]);
}

export function hasUnsavedText(): boolean {
  if (dirtyForms.size > 0) return true;
  return Array.from(document.querySelectorAll("textarea")).some((area) => {
    const initial = initialTexts.get(area);
    return (
      initial !== undefined &&
      area.offsetParent !== null &&
      area.value.trim() !== "" &&
      area.value !== initial
    );
  });
}
