import { clearDraft, readDraft, writeDraft } from "@/common/utils/draftStorage";
import { useCallback, useState } from "react";

/**
 * 이 브라우저에만 남는 쓰던 글 — `draftKey`가 바뀌면 그 글을 새로 읽는다.
 * 다른 줄을 열었다가 돌아와도 남고, 보내거나 로그아웃하면 지운다(AJ-25 · AJ-52).
 */
export function useDraftText(draftKey: string) {
  const [state, setState] = useState(() => ({
    key: draftKey,
    text: readDraft(draftKey),
  }));
  let text = state.text;
  if (state.key !== draftKey) {
    text = readDraft(draftKey);
    setState({ key: draftKey, text });
  }

  const setText = useCallback(
    (next: string) => {
      writeDraft(draftKey, next);
      setState({ key: draftKey, text: next });
    },
    [draftKey]
  );

  /** 보낸 뒤 지운다. 그새 다른 줄로 옮겼어도 보낸 글만 지운다 */
  const clear = useCallback(() => {
    clearDraft(draftKey);
    setState((prev) =>
      prev.key === draftKey ? { key: draftKey, text: "" } : prev
    );
  }, [draftKey]);

  return { text, setText, clear };
}
