/*
  쓰던 글 — 이 브라우저에만 저장하고, 보내거나 로그아웃하면 지운다.
  저장 공간을 쓸 수 없는 브라우저에서는 저장만 되지 않고 화면은 그대로 쓸 수 있다.
*/

const PREFIX = "admin-draft:";

export function readDraft(key: string): string {
  try {
    return localStorage.getItem(PREFIX + key) ?? "";
  } catch {
    return "";
  }
}

export function writeDraft(key: string, text: string) {
  try {
    if (text) localStorage.setItem(PREFIX + key, text);
    else localStorage.removeItem(PREFIX + key);
  } catch {
    // 저장하지 못해도 화면의 글은 남아 있다
  }
}

export function clearDraft(key: string) {
  writeDraft(key, "");
}

export function clearAllDrafts() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // 지울 것이 없다
  }
}
