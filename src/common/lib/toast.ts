import { useSyncExternalStore } from "react";

/*
  토스트 네 가지(AJ-62 · DS 10장) — 완료 · 안내 · 실패 · 진행 중.
  그리는 것은 `Toaster`가 하고, 여기는 무엇을 띄울지만 정한다.

    toast.success("글로우랩 입점 신청을 승인했습니다.", { action: { label: "보기", onClick } })
    toast.info("이지원 운영자가 먼저 답변했습니다.")
    toast.error("답변을 등록하지 못했습니다.", { description: "쓴 글은 그대로 있습니다." })
    toast.promise(upload(), { loading: "사진 3장을 올리고 있습니다.", success: "…", error: "…" })
*/

export type ToastKind = "success" | "info" | "error" | "loading";

export interface ToastOptions {
  /** 둘째 줄 — 실패는 왜 안 됐는지와 쓴 글이 남아 있는지를 적는다 */
  description?: string;
  /** 누르면 토스트가 닫힌다. 돈이 나가는 일(지급 · 환불)의 실패에 「다시 시도」를 두지 않는다 */
  action?: { label: string; onClick: () => void };
}

export interface ToastItem extends ToastOptions {
  id: number;
  kind: ToastKind;
  message: string;
}

const MAX_VISIBLE = 3;
/** 이보다 오래 걸리는 일만 「진행 중」을 띄운다 */
const LOADING_DELAY_MS = 2000;

let items: Array<ToastItem> = [];
let nextId = 1;
const listeners = new Set<() => void>();

function commit(next: Array<ToastItem>) {
  items = next;
  listeners.forEach((listener) => listener());
}

const closesItself = (item: ToastItem) =>
  item.kind === "success" || item.kind === "info";

function show(
  kind: ToastKind,
  message: string | undefined,
  options: ToastOptions = {},
  /** 이 토스트의 자리에 바꿔 넣는다(진행 중 → 완료 · 실패) */
  replaceId?: number
): number {
  const item: ToastItem = {
    ...options,
    id: nextId++,
    kind,
    message:
      message || "요청을 처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.",
  };
  // 같은 글은 하나로
  const rest = items.filter(
    (other) =>
      other.id === replaceId ||
      other.kind !== kind ||
      other.message !== item.message ||
      other.description !== item.description
  );
  const next = rest.some((other) => other.id === replaceId)
    ? rest.map((other) => (other.id === replaceId ? item : other))
    : [item, ...rest];
  // 넘치면 오래된 완료 · 안내부터 닫는다
  while (next.length > MAX_VISIBLE) {
    const oldest = next
      .filter((other) => other.id !== item.id && closesItself(other))
      .at(-1);
    next.splice(oldest ? next.indexOf(oldest) : next.length - 1, 1);
  }
  commit(next);
  return item.id;
}

function dismiss(id: number) {
  commit(items.filter((item) => item.id !== id));
}

type Resolved<A> = string | ((value: A) => string);
const resolve = <A>(text: Resolved<A>, value: A) =>
  typeof text === "function" ? text(value) : text;

/** 2초를 넘기면 「진행 중」이 뜨고, 끝나면 같은 자리에서 완료나 실패로 바뀐다. 글을 비우면 부른 쪽이 띄운다 */
async function promise<T>(
  task: Promise<T>,
  messages: {
    loading: string;
    success?: Resolved<T>;
    /** 비우면 실패 알림은 부른 쪽(또는 공용 알림)이 띄운다 */
    error?: Resolved<unknown>;
  }
): Promise<T> {
  let loadingId: number | undefined;
  const timer = window.setTimeout(() => {
    loadingId = show("loading", messages.loading);
  }, LOADING_DELAY_MS);
  try {
    const value = await task;
    window.clearTimeout(timer);
    if (messages.success) {
      show("success", resolve(messages.success, value), {}, loadingId);
    } else if (loadingId !== undefined) {
      dismiss(loadingId);
    }
    return value;
  } catch (error) {
    window.clearTimeout(timer);
    if (messages.error) {
      show("error", resolve(messages.error, error), {}, loadingId);
    } else if (loadingId !== undefined) {
      dismiss(loadingId);
    }
    throw error;
  }
}

const toast = {
  success: (message: string, options?: ToastOptions) =>
    show("success", message, options),
  info: (message: string, options?: ToastOptions) =>
    show("info", message, options),
  error: (message: string | undefined, options?: ToastOptions) =>
    show("error", message, options),
  promise,
  dismiss,
};

export default toast;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useToastItems() {
  return useSyncExternalStore(subscribe, () => items);
}
