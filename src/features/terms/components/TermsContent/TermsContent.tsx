import { NOTICE_WARN_CLASS } from "@/common/constants/dsStyle";
import { cn } from "@/lib/utils";
import {
  parseTermsContent,
  type ParsedTermsContent,
} from "@/features/terms/utils/termsHtml";
import { useDeferredValue, useMemo } from "react";

/*
  HTML 본문 모양 — 저장 HTML에는 style이 없으니 이 틀에서만 꾸민다.
  표: 칸 테두리 n-200 · 머리 칸 n-100 바탕 · n-700 글자. 폭은 내용만큼(max-content)이되 최소 100%라
  5열 표가 찌그러지지 않고 틀(TERMS_TABLE_WRAP_CLASS) 안에서 가로로 스크롤된다.
  긴 칸 글이 한 줄로 늘어지지 않게 표 폭은 960px에서 멈추고 그 안에서 줄을 바꾼다.
*/
const HTML_BODY_CLASS = cn(
  "leading-[1.75]",
  "[&>:first-child]:mt-0 [&>:last-child]:mb-0",
  "[&_h1]:mb-2 [&_h1]:mt-6 [&_h1]:text-[16px] [&_h1]:font-semibold",
  "[&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:text-[15px] [&_h2]:font-semibold",
  "[&_h3]:mb-1.5 [&_h3]:mt-4 [&_h3]:text-[14px] [&_h3]:font-semibold",
  "[&_h4]:mb-1 [&_h4]:mt-3 [&_h4]:text-[13px] [&_h4]:font-semibold",
  "[&_p]:my-2",
  "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:my-0.5",
  "[&_strong]:font-semibold",
  "[&_table]:w-max [&_table]:min-w-full [&_table]:max-w-[960px] [&_table]:border-collapse [&_table]:text-[12px] [&_table]:leading-[1.6]",
  "[&_td]:border [&_td]:border-sz-n-200 [&_td]:px-2.5 [&_td]:py-[7px] [&_td]:text-left [&_td]:align-top",
  "[&_th]:border [&_th]:border-sz-n-200 [&_th]:bg-sz-n-100 [&_th]:px-2.5 [&_th]:py-[7px] [&_th]:text-left [&_th]:align-top [&_th]:font-semibold [&_th]:text-sz-n-700"
);

interface TermsContentBodyProps {
  content: string;
  parsed: ParsedTermsContent;
  /** 바깥 상자(높이 · 테두리 · 바탕 · 여백). 글자 크기와 줄간은 여기서 정한다 */
  className?: string;
}

/** 이미 정화한 결과를 그린다 — 미리보기처럼 빠진 수도 함께 쓰는 곳용 */
export function TermsContentBody(props: TermsContentBodyProps) {
  const { content, parsed, className } = props;

  if (!parsed.isHtml) {
    // 예전 일반 텍스트 본문 — 조항 단위 줄바꿈이 곧 의미 구분이라 그대로 보존한다
    return (
      <div
        className={cn(
          "whitespace-pre-wrap text-[13px] leading-[1.9] text-sz-n-900",
          className
        )}
      >
        {content}
      </div>
    );
  }

  return (
    <div
      className={cn("text-[13px] text-sz-n-900", HTML_BODY_CLASS, className)}
      // parseTermsContent가 허용 목록(DOMPurify)으로 정화한 HTML이다
      dangerouslySetInnerHTML={{ __html: parsed.html }}
    />
  );
}

interface TermsContentProps {
  content: string;
  className?: string;
}

/** 약관 본문 — HTML이면 정화해 그리고, 아니면 글자 그대로 보인다 */
export default function TermsContent(props: TermsContentProps) {
  const { content, className } = props;
  const parsed = useMemo(() => parseTermsContent(content), [content]);

  return (
    <TermsContentBody content={content} parsed={parsed} className={className} />
  );
}

/** 본문 입력 안내 — 붙여 넣을 수 있는 HTML 범위 */
export function TermsHtmlHint() {
  return (
    <p className="mt-1.5 text-[11px] leading-[1.55] text-sz-n-500">
      HTML을 그대로 붙여 넣을 수 있습니다. 허용 태그는 h1~h4 · p · ul · li ·
      table(thead · tbody · tr · th · td, 속성은 colspan · rowspan만) · br ·
      strong이고, 링크 · 이미지 · 스타일 · 스크립트는 빠집니다. 「&lt;」로
      시작하지 않으면 일반 텍스트로 저장 · 표시됩니다.
    </p>
  );
}

interface TermsContentPreviewProps {
  content: string;
}

/**
 * 등록 화면 미리보기. 원문은 등록 후 고칠 수 없으니(updatable=false) 저장 뒤 보일 모습을
 * 등록 전에 보여 주고, 정화로 빠지는 태그 · 속성이 있으면 알린다.
 */
export function TermsContentPreview(props: TermsContentPreviewProps) {
  // 긴 방침을 붙여 넣어도 입력이 끊기지 않게 미리보기는 한 박자 늦게 그린다
  const content = useDeferredValue(props.content);
  const parsed = useMemo(() => parseTermsContent(content), [content]);

  if (content.trim().length === 0) {
    return null;
  }

  return (
    <div className="mt-3">
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="text-[12px] font-semibold text-sz-n-900">
          미리보기
        </span>
        <span className="text-[11px] text-sz-n-500">
          {parsed.isHtml ? "HTML로 표시" : "일반 텍스트로 표시"}
        </span>
      </div>
      {parsed.removedCount > 0 && (
        <p className={cn(NOTICE_WARN_CLASS, "mb-2")}>
          허용되지 않은 태그 · 속성 {parsed.removedCount}개는 저장 후 보이지
          않습니다. 등록 후에는 고칠 수 없으니 아래 모습을 확인하세요.
        </p>
      )}
      <TermsContentBody
        content={content}
        parsed={parsed}
        className="max-h-[420px] overflow-auto rounded-[6px] border border-sz-n-200 bg-sz-n-50 px-[18px] py-4"
      />
    </div>
  );
}
