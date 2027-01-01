import { useDraftText } from "@/common/hooks/useDraftText";
import { useCallback, useMemo, useState } from "react";

export interface BroadcastDraft {
  title: string;
  content: string;
  /** 받는 사람의 운영팀 채널 */
  threadIds: Array<number>;
  /** 마지막으로 보내려 한 글의 멱등키와 그때의 내용 */
  sending: { clientKey: string; signature: string } | null;
}

export const EMPTY_BROADCAST_DRAFT: BroadcastDraft = {
  title: "",
  content: "",
  threadIds: [],
  sending: null,
};

/** 쓰는 중인 전체 메시지 — 이 브라우저에 하나만 남는다. 파일은 화면을 떠나면 사라진다 */
export function useBroadcastDraft() {
  const { text, setText, clear } = useDraftText("broadcast");
  const [files, setFiles] = useState<Array<File>>([]);
  const draft = useMemo<BroadcastDraft | null>(() => {
    if (!text) return null;
    try {
      return {
        ...EMPTY_BROADCAST_DRAFT,
        ...(JSON.parse(text) as Partial<BroadcastDraft>),
      };
    } catch {
      return null;
    }
  }, [text]);

  const update = useCallback(
    (patch: Partial<BroadcastDraft>) =>
      setText(
        JSON.stringify({ ...(draft ?? EMPTY_BROADCAST_DRAFT), ...patch })
      ),
    [draft, setText]
  );
  const discard = useCallback(() => {
    clear();
    setFiles([]);
  }, [clear]);

  /**
   * 이번에 보낼 글의 멱등키. 글 · 받는 사람 · 파일이 그대로면 같은 키라
   * 다시 눌러도 서버가 한 번만 보내고, 하나라도 고치면 새 키가 된다.
   */
  const takeClientKey = useCallback(
    (message: { title: string; content: string; threadIds: Array<number> }) => {
      const signature = JSON.stringify([
        message.title,
        message.content,
        [...message.threadIds].sort((a, b) => a - b),
        files.map((file) => [file.name, file.size, file.lastModified]),
      ]);
      if (draft?.sending?.signature === signature) {
        return draft.sending.clientKey;
      }
      const clientKey = crypto.randomUUID();
      update({ sending: { clientKey, signature } });
      return clientKey;
    },
    [draft, files, update]
  );

  return { draft, files, setFiles, update, discard, takeClientKey };
}
