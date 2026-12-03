import DOMPurify from "dompurify";

/*
  약관 · 방침 본문(TermsVersion.content) HTML 규칙 — 세 앱 · 소비자 앱 공통(요청서 12-03 §D).

  개인정보 처리방침의 표 8개를 살리려고 본문을 HTML로 받는다. 서버도 저장할 때 정화하지만(D-1)
  화면에서도 한 번 더 정화한다. 예전 본문은 일반 텍스트라 HTML이 아니면 지금처럼 글자 그대로 보인다.
*/

/** 허용 태그 — 링크 · 이미지 · style · class · 이벤트 속성은 전부 뺀다 */
export const TERMS_ALLOWED_TAGS = [
  "h1",
  "h2",
  "h3",
  "h4",
  "p",
  "ul",
  "li",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "br",
  "strong",
];

/** 허용 속성 — 표 칸 합치기만 */
export const TERMS_ALLOWED_ATTR = ["colspan", "rowspan"];

/** 표 가로 스크롤 틀 — 정화한 뒤에 화면이 감싼다(저장 HTML에는 넣지 않는다) */
export const TERMS_TABLE_WRAP_CLASS = "terms-table-wrap my-3 max-w-full overflow-x-auto";

const HTML_BLOCK_PATTERN = /<(p|h[1-4]|ul|table|br|strong)[\s>/]/i;

/**
 * HTML 본문인지 — `<`로 시작하고 허용 블록 태그가 하나라도 있으면 HTML로 본다.
 * 서버가 나중에 본문 형식(TEXT · HTML) 필드를 주면 이 추측 대신 그 값을 쓴다.
 */
export function isTermsHtml(content: string) {
  const trimmed = content.trim();
  return trimmed.startsWith("<") && HTML_BLOCK_PATTERN.test(trimmed);
}

export interface ParsedTermsContent {
  isHtml: boolean;
  /** 정화 · 표 감싸기를 마친 HTML. 일반 텍스트면 빈 문자열 */
  html: string;
  /** 정화로 빠진 태그 · 속성 수(주석 포함). 일반 텍스트면 0 */
  removedCount: number;
}

/** 허용 목록으로 정화한 뒤 `<table>`마다 가로 스크롤 틀을 씌운다 */
export function parseTermsContent(content: string): ParsedTermsContent {
  if (!isTermsHtml(content)) {
    return { isHtml: false, html: "", removedCount: 0 };
  }

  const sanitized = DOMPurify.sanitize(content, {
    ALLOWED_TAGS: TERMS_ALLOWED_TAGS,
    ALLOWED_ATTR: TERMS_ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
  });
  // sanitize가 부를 때마다 새로 채운다 — 바로 읽어야 이번 결과다.
  // 파싱 틀인 <body>도 허용 목록 밖이라 늘 한 건 잡히므로 뺀다
  const removedCount = DOMPurify.removed.filter(
    (entry) => !("element" in entry && entry.element.nodeName === "BODY")
  ).length;

  const doc = new DOMParser().parseFromString(sanitized, "text/html");
  doc.body.querySelectorAll("table").forEach((table) => {
    const wrap = doc.createElement("div");
    wrap.className = TERMS_TABLE_WRAP_CLASS;
    table.replaceWith(wrap);
    wrap.appendChild(table);
  });

  return { isHtml: true, html: doc.body.innerHTML, removedCount };
}
