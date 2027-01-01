import { PhotoDialog } from "@/common/components/Dialog/PhotoDialog";
import { FOCUS_RING } from "@/common/components/Panel/panelStyle";
import { formatEventTime } from "@/common/utils/dueText";
import type { AdminPostDetail } from "@/features/post/types";
import { formatPostedAt } from "@/features/post/utils/postText";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const won = (value: number) => `${value.toLocaleString()}원`;

/** 시안 11 가운데 — 소비자가 보는 모습. 게시물이 바뀌면 `key`로 새로 그린다 */
export default function PostContent(props: { post: AdminPostDetail }) {
  const { post } = props;
  const { author, groupBuy } = post;
  const images = post.images ?? [];

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-4">
      <div className="mb-3 flex items-baseline justify-between gap-2.5">
        <Link
          to={`/showroom/list/${author?.showroomId ?? ""}`}
          target="_blank"
          rel="noreferrer"
          className={`min-w-0 truncate rounded-[4px] text-[15px] font-semibold leading-[22px] text-sz-n-900 hover:underline ${FOCUS_RING}`}
        >
          {author?.showroomName ?? "쇼룸"} ↗
        </Link>
        <span className="shrink-0 text-[12px] tabular-nums text-sz-n-600">
          {formatPostedAt(post)}
        </span>
      </div>
      {groupBuy ? (
        <>
          <p className="text-[12px] leading-[18px] text-sz-n-600">
            유료 광고 포함 · {groupBuy.brandName}으로부터 대가를 받아 진행하는
            공동구매입니다
          </p>
          <h2 className="mb-2.5 mt-2 text-[17px] font-semibold leading-[25px] text-sz-n-900">
            {groupBuy.postTitle}
          </h2>
        </>
      ) : (
        images.length > 0 && <PhotoSlide post={post} />
      )}
      <p className="whitespace-pre-line text-[14px] leading-[23px] text-sz-n-900 [overflow-wrap:anywhere]">
        {post.content}
      </p>
      {groupBuy && (
        <ul className="mt-4 border-t border-sz-n-200">
          {groupBuy.products.map((product) => (
            <li
              key={product.productId}
              className="flex gap-3 border-b border-sz-n-100 py-3"
            >
              <span className="size-14 shrink-0 overflow-hidden rounded-[4px] bg-sz-n-100">
                {product.imageUrl && (
                  <img
                    src={product.imageUrl}
                    alt=""
                    className="size-full object-contain"
                  />
                )}
              </span>
              <p className="text-[13px] leading-5 text-sz-n-900">
                {product.name}
                <br />
                <b className="font-semibold">{won(product.groupBuyPrice)}</b>
                {product.regularPrice > product.groupBuyPrice && (
                  <s className="ml-1.5 text-[12px] text-sz-n-500">
                    {won(product.regularPrice)}
                  </s>
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
      {groupBuy?.startAt && groupBuy.endAt && (
        <p className="mt-3 text-[12px] leading-[18px] tabular-nums text-sz-n-600">
          {formatEventTime(groupBuy.startAt)} ~{" "}
          {formatEventTime(groupBuy.endAt)}
        </p>
      )}
    </div>
  );
}

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.matches("input, textarea, select, [contenteditable]");

/** 게시물 비율 그대로 한 장씩. ‹ › 버튼이나 ← → 키로 넘기고, 누르면 원본이 크게 열린다 */
function PhotoSlide(props: { post: AdminPostDetail }) {
  const { post } = props;
  const images = [...(post.images ?? [])].sort(
    (a, b) => a.sortOrder - b.sortOrder
  );
  const [index, setIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const last = images.length - 1;
  const image = images[Math.min(index, last)];

  useEffect(() => {
    if (isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (isTyping(event.target)) return;
      if (document.querySelector('[role="dialog"]')) return;
      setIndex((value) =>
        event.key === "ArrowLeft"
          ? Math.max(0, value - 1)
          : Math.min(last, value + 1)
      );
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, last]);

  const arrow = `absolute top-1/2 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white pb-0.5 text-[18px] leading-none text-sz-n-900 shadow-[0_1px_6px_rgba(26,27,31,0.2)] hover:bg-sz-n-100 ${FOCUS_RING}`;

  return (
    <div className="relative mb-3.5">
      <button
        type="button"
        aria-label={`사진 ${index + 1} 크게 보기`}
        onClick={() => setIsOpen(true)}
        style={{ aspectRatio: post.aspectRatio ?? 1 }}
        className={`block w-full cursor-zoom-in overflow-hidden rounded-[6px] bg-sz-n-100 ${FOCUS_RING}`}
      >
        <img
          src={image.imageUrl ?? image.originalUrl ?? ""}
          alt={`게시물 사진 ${index + 1}`}
          className="size-full object-cover"
        />
      </button>
      {images.length > 1 && (
        <span className="pointer-events-none absolute right-2.5 top-2.5 rounded-[11px] bg-[rgba(26,27,31,0.66)] px-[9px] text-[12px] leading-[22px] tabular-nums text-white">
          {index + 1} / {images.length}
        </span>
      )}
      {index > 0 && (
        <button
          type="button"
          aria-label="이전 사진"
          className={`${arrow} left-2.5`}
          onClick={() => setIndex(index - 1)}
        >
          ‹
        </button>
      )}
      {index < last && (
        <button
          type="button"
          aria-label="다음 사진"
          className={`${arrow} right-2.5`}
          onClick={() => setIndex(index + 1)}
        >
          ›
        </button>
      )}
      {isOpen && (
        <PhotoDialog
          urls={images.map((item) => item.originalUrl ?? item.imageUrl ?? "")}
          index={index}
          onIndexChange={setIndex}
          onClose={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}
