import type { TermsDiff } from "@/features/terms/utils/termsDiff";
import { cn } from "@/lib/utils";
import { useMemo } from "react";

/** 본문이 스크롤되는 자리 */
export const TERMS_SCROLL_CLASS =
  "min-h-0 flex-1 overflow-auto px-8 pb-10 pt-5 outline-none";

/** 저장한 HTML에는 스타일이 없으므로 모양은 여기서만 정한다(시안 `.txb`) */
export const TERMS_BODY_CLASS = cn(
  "break-keep text-[14px] leading-[23px] text-sz-n-900 [overflow-wrap:anywhere]",
  "[&_p]:mb-[9px] [&_strong]:font-semibold [&_ul]:mb-[9px] [&_ul]:list-disc [&_ul]:pl-5 [&_li]:mb-1",
  "[&_h1]:mb-[18px] [&_h1]:text-[18px] [&_h1]:font-semibold [&_h1]:leading-7",
  "[&_h2]:mb-2 [&_h2]:mt-7 [&_h2]:text-[16px] [&_h2]:font-semibold [&_h2]:leading-6",
  "[&>h2:first-child]:mb-[18px] [&>h2:first-child]:mt-0 [&>h2:first-child]:text-[18px] [&>h2:first-child]:leading-7",
  "[&_h3]:mb-2 [&_h3]:mt-7 [&_h3]:text-[16px] [&_h3]:font-semibold [&_h3]:leading-6",
  "[&_h4]:mb-2 [&_h4]:mt-[22px] [&_h4]:font-semibold [&>:first-child]:mt-0",
  "[&_table]:mb-4 [&_table]:mt-1 [&_table]:w-full [&_table]:border-collapse [&_table]:text-[13px] [&_table]:leading-5",
  "[&_td]:min-w-[72px] [&_td]:border [&_td]:border-sz-n-200 [&_td]:px-2.5 [&_td]:py-[7px] [&_td]:align-top",
  "[&_th]:min-w-[72px] [&_th]:border [&_th]:border-sz-n-200 [&_th]:px-2.5 [&_th]:py-[7px] [&_th]:text-left [&_th]:align-top [&_th]:font-semibold",
  "[&_th]:bg-sz-n-50 [&_tr:first-child>td]:bg-sz-n-50 [&_tr:first-child>td]:font-semibold"
);

/** 등록한 본문. `html`은 `toViewHtml`이 정화한 것이다 */
export function TermsBody(props: { html: string }) {
  // 「1. …」 항목은 조 · 항보다 한 칸 들여 보인다
  const html = useMemo(
    () => props.html.replace(/<p>(?=\d{1,2}\. )/g, '<p class="pl-5">'),
    [props.html]
  );
  return (
    <div tabIndex={0} aria-label="본문" className={TERMS_SCROLL_CLASS}>
      <div
        className={TERMS_BODY_CLASS}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}

/** 시안 `.df` — 앞 버전과 바뀐 문장만 조마다 묶어 보인다 */
export function TermsDiffView(props: { diff: TermsDiff }) {
  const { diff } = props;
  return (
    <div
      tabIndex={0}
      aria-label="바뀐 곳"
      className={cn(
        TERMS_SCROLL_CLASS,
        "break-keep text-[14px] leading-[23px] text-sz-n-900 [overflow-wrap:anywhere]"
      )}
    >
      {diff.count === 0 && <p>앞 버전과 같습니다</p>}
      {diff.groups.map((group, groupIndex) => (
        <section
          key={groupIndex}
          className="mb-5 border-b border-sz-n-200 pb-2.5 last:border-b-0"
        >
          <h3 className="mb-2 font-semibold">{group.heading || "머리말"}</h3>
          {group.rows.map((parts, rowIndex) => (
            <p key={rowIndex} className="mb-[9px]">
              {parts.map((part, partIndex) => (
                <span key={partIndex}>
                  {part.kind === "same" && part.text}
                  {part.kind === "del" && (
                    <del className="text-sz-n-500 decoration-sz-n-400">
                      {part.text}
                    </del>
                  )}
                  {part.kind === "ins" && (
                    <ins className="bg-[#DDE5FF] py-px no-underline">
                      {part.text}
                    </ins>
                  )}{" "}
                </span>
              ))}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}

const TAB_CLASS =
  "shrink-0 cursor-pointer whitespace-nowrap rounded-[4px] text-[14px] leading-6 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sz-accent-500";

/** 시안 `.th` — 문서 이름 · 버전 · 오른쪽 「본문 · 바뀐 곳 N」 */
export function TermsBodyHeader(props: {
  name: string;
  sub?: string;
  /** 비우면 탭이 없다(버전이 없는 문서 · 붙여 넣기 전) */
  tab?: "body" | "diff";
  /** 앞 버전이 없으면 `null` — 「바뀐 곳」을 그리지 않는다 */
  diffCount?: number | null;
  onTabChange?: (tab: "body" | "diff") => void;
  children?: React.ReactNode;
}) {
  const { name, sub, tab, diffCount = null, onTabChange, children } = props;
  const tabButton = (value: "body" | "diff", label: string) => (
    <button
      type="button"
      aria-pressed={tab === value}
      onClick={() => onTabChange?.(value)}
      className={cn(
        TAB_CLASS,
        tab === value
          ? "font-semibold text-sz-accent-600"
          : "text-sz-n-600 hover:text-sz-n-900"
      )}
    >
      {label}
    </button>
  );

  return (
    <div className="flex h-14 shrink-0 items-center gap-[18px] border-b border-sz-n-200 px-6">
      <h2
        title={name}
        className="mr-auto min-w-0 truncate text-[16px] font-semibold leading-6 text-sz-n-900"
      >
        {name}
        {sub && (
          <span className="ml-2 font-normal tabular-nums text-sz-n-600">
            {sub}
          </span>
        )}
      </h2>
      {tab && tabButton("body", "본문")}
      {tab && diffCount !== null && tabButton("diff", `바뀐 곳 ${diffCount}`)}
      {children}
    </div>
  );
}

export const TERMS_HEADER_BUTTON_CLASS = `${TAB_CLASS} text-sz-n-600 hover:text-sz-n-900`;
