import { useDraftText } from "@/common/hooks/useDraftText";
import { useCallback, useMemo, useState } from "react";

export interface BroadcastDraft {
  title: string;
  content: string;
  recipientIds: Array<string>;
}

const EMPTY: BroadcastDraft = { title: "", content: "", recipientIds: [] };

/** 쓰는 중인 전체 메시지 — 이 브라우저에 하나만 남는다. 파일은 화면을 떠나면 사라진다 */
export function useBroadcastDraft() {
  const { text, setText, clear } = useDraftText("broadcast");
  const [files, setFiles] = useState<Array<File>>([]);
  const draft = useMemo<BroadcastDraft | null>(() => {
    if (!text) return null;
    try {
      return { ...EMPTY, ...(JSON.parse(text) as Partial<BroadcastDraft>) };
    } catch {
      return null;
    }
  }, [text]);

  const update = useCallback(
    (patch: Partial<BroadcastDraft>) =>
      setText(JSON.stringify({ ...(draft ?? EMPTY), ...patch })),
    [draft, setText]
  );
  const discard = useCallback(() => {
    clear();
    setFiles([]);
  }, [clear]);

  return { draft, files, setFiles, update, discard };
}
