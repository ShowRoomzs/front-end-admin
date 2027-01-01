import { useGetPostRevisions } from "@/features/groupBuy/hooks/useAdminGroupBuy";
import {
  hasOpened,
  isPostExposureSuspended,
  isSelling,
  type Detail,
} from "@/features/groupBuy/utils/view";
import {
  postChange,
  type PostPart,
} from "@/features/groupBuy/utils/postChange";
import { monthDayTime } from "@/features/contract/utils/datetime";
import { formatKRW } from "@/features/contract/utils/format";
import { useMemo } from "react";

const CLOSED = ["ENDED", "SETTLED", "SUSPENDED", "TERMINATED"];

/** 소비자에게 지금 보이지 않는 까닭 */
function hiddenNote(detail: Detail): string | null {
  if (CLOSED.includes(detail.groupBuy.status)) {
    return hasOpened(detail)
      ? "판매가 종료돼 소비자에게 보이지 않습니다. 원문은 그대로 보관합니다."
      : "소비자에게 보인 적이 없는 게시물입니다. 원문은 그대로 보관합니다.";
  }
  return isPostExposureSuspended(detail.post.status)
    ? "노출이 중지되어 소비자에게 보이지 않습니다"
    : null;
}

interface Chunk extends PostPart {
  /** 한 문장이 두 문단에 걸치면 설명은 마지막 조각에만 적는다 */
  isEnd: boolean;
}

/** 빈 줄을 경계로 문단을 나눈다. 줄바꿈이 두 조각에 나뉘어 붙어 있어도 이어서 센다 */
function toParagraphs(parts: Array<PostPart>): Array<Array<Chunk>> {
  const paragraphs: Array<Array<Chunk>> = [[]];
  let breaks = 0;
  parts.forEach((part) => {
    const lines = part.text.split("\n");
    const lastLine = lines.map((line) => !!line.trim()).lastIndexOf(true);
    lines.forEach((line, index) => {
      if (index > 0) breaks += 1;
      if (!line.trim()) return;
      if (breaks > 1) paragraphs.push([]);
      const current = paragraphs[paragraphs.length - 1];
      // 지운 문장의 설명은 이미 한 줄을 차지한다
      const isNewLine =
        breaks === 1 &&
        current.length > 0 &&
        current.at(-1)?.kind !== "removed";
      current.push({
        ...part,
        text: isNewLine ? `\n${line}` : line,
        isEnd: index === lastLine,
      });
      breaks = 0;
    });
  });
  return paragraphs.filter((chunks) => chunks.length > 0);
}

/** 지운 문장은 취소선과 언제 지웠는지, 새 문장은 파란 바탕 */
function ChangedText(props: { chunks: Array<Chunk>; hiddenAt?: string }) {
  const { chunks, hiddenAt } = props;
  return chunks.map(({ text, kind, removedAt, isEnd }, index) => {
    if (kind === "same") return text;
    if (kind === "added") {
      return (
        <ins
          key={index}
          className="bg-sz-accent-50 px-px py-0.5 text-sz-n-900 no-underline"
        >
          {text}
        </ins>
      );
    }
    return (
      <span key={index}>
        <del className="text-sz-n-500">{text.trimEnd()}</del>
        {isEnd && (
          <small className="mb-2.5 block text-[12px] leading-[18px] text-sz-n-600">
            {hiddenAt
              ? `${monthDayTime(hiddenAt)}에 노출을 중지한 문장`
              : `${removedAt ? `${monthDayTime(removedAt)}에 ` : ""}인플루언서가 지웠습니다`}
          </small>
        )}
      </span>
    );
  });
}

/** 상세 왼쪽 「게시물」 — 소비자가 보는 내용과 순서 그대로 */
export default function PostPaper({ detail }: { detail: Detail }) {
  const { groupBuy, post, items, timeline, creator, adminSuspension } = detail;
  const basis = !isSelling(detail)
    ? null
    : adminSuspension && post.editCount > 0
      ? "noticeBasis"
      : detail.post.hidden?.fixedAt
        ? "hiddenBasis"
        : null;
  const { data: revisions } = useGetPostRevisions(
    groupBuy.groupBuyId,
    basis !== null
  );
  const paragraphs = useMemo(
    () =>
      toParagraphs(
        (basis && revisions && postChange(revisions, basis)) || [
          { text: post.content ?? "", kind: "same" },
        ]
      ),
    [basis, revisions, post.content]
  );
  const note = hiddenNote(detail);

  return (
    <div
      tabIndex={0}
      aria-label="게시물"
      className="min-h-0 flex-1 overflow-y-auto bg-sz-n-100 p-6 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sz-accent-500"
    >
      {post.title === null && post.content === null ? (
        <p className="text-center text-[13px] leading-5 text-sz-n-700">
          인플루언서가 아직 게시물을 등록하지 않았습니다
        </p>
      ) : (
        <>
          {note && (
            <p className="mx-auto mb-3 max-w-[420px] break-keep text-center text-[13px] leading-5 text-sz-n-700">
              {note}
            </p>
          )}
          <article className="mx-auto max-w-[420px] break-keep rounded-[8px] border border-sz-n-200 bg-white px-6 pb-6 pt-[22px]">
            <p className="flex items-center gap-2.5 text-[13px] font-semibold leading-5 text-sz-n-900">
              <span
                aria-hidden
                className="size-8 shrink-0 rounded-full bg-sz-n-200"
              />
              {creator.name}
            </p>
            <p className="mt-3.5 text-[12px] leading-[18px] text-sz-n-600">
              {post.disclosureText}
            </p>
            <h2 className="mb-2.5 mt-2 text-[17px] font-semibold leading-[25px] text-sz-n-900">
              {post.title}
            </h2>
            <div className="whitespace-pre-line text-[14px] leading-[23px] text-[#2b2d33] [overflow-wrap:anywhere]">
              {paragraphs.map((chunks, index) => (
                <p key={index} className="mb-2">
                  <ChangedText
                    chunks={chunks}
                    hiddenAt={
                      basis === "hiddenBasis"
                        ? post.hidden?.hiddenAt
                        : undefined
                    }
                  />
                </p>
              ))}
            </div>
            <ul className="mt-4 border-t border-sz-n-200">
              {items.map((item, index) => (
                <li
                  key={item.productId ?? index}
                  className="grid grid-cols-[48px_minmax(0,1fr)] items-center gap-3 border-b border-sz-n-100 py-3 text-[13px] leading-5 text-sz-n-900"
                >
                  <span
                    aria-hidden
                    className="size-12 rounded-[6px] bg-sz-n-200"
                  />
                  <div>
                    {item.productName}
                    <p className="tabular-nums">
                      <b className="font-semibold">
                        {formatKRW(item.groupBuyPrice)}
                      </b>
                      {item.regularPrice !== null && (
                        <s className="ml-1.5 text-[12px] text-sz-n-500">
                          {formatKRW(item.regularPrice)}
                        </s>
                      )}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[12px] tabular-nums leading-[18px] text-sz-n-600">
              {monthDayTime(timeline.startAt)} ~ {monthDayTime(timeline.endAt)}
            </p>
          </article>
        </>
      )}
    </div>
  );
}
