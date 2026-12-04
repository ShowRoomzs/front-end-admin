import { NOTICE_WARN_CLASS } from "@/common/constants/dsStyle";
import { cn } from "@/lib/utils";
import { TERMS_CONTENT_PREVIEW_QUERY_KEY } from "@/features/terms/constants/queryKey";
import { termsService } from "@/features/terms/services/termsService";
import type { TermsContentFormat } from "@/features/terms/types/terms";
import {
  countRemovedOnSave,
  parseTermsContent,
  type ParsedTermsContent,
} from "@/features/terms/utils/termsHtml";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { useEffect, useMemo, useState } from "react";

/** 서버 에러 본문의 message — 미리보기 400(정리 뒤 보이는 글자 없음) 안내용 */
function getApiErrorMessage(error: unknown): string | undefined {
  if (!axios.isAxiosError<{ message?: string }>(error)) {
    return undefined;
  }
  return error.response?.data?.message;
}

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
  /** 서버 본문 형식 — 있으면 추측하지 않고 따른다(HTML · TEXT). 옛 응답이면 비어 있다 */
  contentFormat?: TermsContentFormat | null;
  className?: string;
}

/** 약관 본문 — HTML이면 정화해 그리고, 일반 텍스트(TEXT)면 글자 그대로 보인다 */
export default function TermsContent(props: TermsContentProps) {
  const { content, contentFormat, className } = props;
  const parsed = useMemo(
    () => parseTermsContent(content, contentFormat),
    [content, contentFormat]
  );

  return (
    <TermsContentBody content={content} parsed={parsed} className={className} />
  );
}

/** 본문 입력 안내 — 서버 저장 규칙(`TermsContentSanitizer`) */
export function TermsHtmlHint() {
  return (
    <p className="mt-1.5 text-[11px] leading-[1.55] text-sz-n-500">
      HTML을 그대로 붙여 넣을 수 있습니다. 저장할 때 허용 태그(h1~h4 · p · ul ·
      li · table · tr · th · td · br · strong)만 남고 속성(칸 합치기 포함) ·
      링크 · 이미지 · 스타일 · 스크립트는 지워집니다(thead · tbody는 벗기고 행은
      남김). 태그 없는 일반 텍스트는 줄마다 문단으로 저장됩니다.
    </p>
  );
}

/** 입력을 멈춘 뒤 서버 미리보기를 부를 때까지 기다리는 시간 */
const PREVIEW_DEBOUNCE_MS = 500;

interface TermsContentPreviewProps {
  content: string;
}

/**
 * 등록 화면 미리보기(12-03 수정요청 D-3). 원문은 등록 후 고칠 수 없으니(updatable=false)
 * 서버 미리보기(`POST /admin/terms/content-preview`)로 **저장될 본문 그대로**를 받아 그린다.
 * 입력이 멈추면(PREVIEW_DEBOUNCE_MS) 부르고, 새 결과가 올 때까지 이전 결과를 흐리게 둔다.
 * 그리는 것은 화면 쪽(TermsContentBody)이 한 번 더 정화한다.
 */
export function TermsContentPreview(props: TermsContentPreviewProps) {
  const { content } = props;
  const [debounced, setDebounced] = useState(content);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(content), PREVIEW_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [content]);

  const hasContent = debounced.trim().length > 0;
  const preview = useQuery({
    queryKey: [TERMS_CONTENT_PREVIEW_QUERY_KEY, debounced],
    queryFn: () => termsService.previewContent(debounced),
    enabled: hasContent,
    placeholderData: keepPreviousData,
    staleTime: Infinity,
    gcTime: 60_000,
    retry: false,
  });

  const removedCount = useMemo(
    () => countRemovedOnSave(debounced),
    [debounced]
  );
  const parsed = useMemo(
    () =>
      preview.data
        ? parseTermsContent(preview.data.content, preview.data.contentFormat)
        : null,
    [preview.data]
  );

  if (content.trim().length === 0) {
    return null;
  }

  const isWaiting = content !== debounced || preview.isFetching;
  const errorMessage = preview.isError
    ? (getApiErrorMessage(preview.error) ??
      "미리보기를 불러오지 못했습니다. 잠시 뒤 본문을 다시 확인해 주세요.")
    : null;

  return (
    <div className="mt-3">
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="text-[12px] font-semibold text-sz-n-900">
          미리보기
        </span>
        <span className="text-[11px] text-sz-n-500">
          {isWaiting ? "서버에서 정리하는 중…" : "저장될 본문 그대로"}
        </span>
      </div>
      {errorMessage ? (
        <p className={NOTICE_WARN_CLASS}>{errorMessage}</p>
      ) : (
        <>
          {removedCount > 0 && (
            <p className={cn(NOTICE_WARN_CLASS, "mb-2")}>
              허용되지 않은 태그 · 속성 {removedCount}개는 저장할 때 지워집니다.
              등록 후에는 고칠 수 없으니 아래 모습을 확인하세요.
            </p>
          )}
          {preview.data && parsed ? (
            <TermsContentBody
              content={preview.data.content}
              parsed={parsed}
              className={cn(
                "max-h-[420px] overflow-auto rounded-[6px] border border-sz-n-200 bg-sz-n-50 px-[18px] py-4 transition-opacity",
                isWaiting && "opacity-60"
              )}
            />
          ) : (
            <p className="rounded-[6px] border border-sz-n-200 bg-sz-n-50 px-[18px] py-4 text-[12px] text-sz-n-500">
              미리보기를 불러오는 중입니다.
            </p>
          )}
        </>
      )}
    </div>
  );
}
