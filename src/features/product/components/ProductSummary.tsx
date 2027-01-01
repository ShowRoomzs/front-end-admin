import { CopyButton } from "@/common/components/Panel/CopyButton";
import {
  HistorySection,
  type HistoryEntry,
} from "@/common/components/Panel/HistorySection";
import {
  KvList,
  KvRow,
  PanelActions,
  PanelSection,
  PanelSide,
  PanelSideBody,
  PanelSideHeader,
} from "@/common/components/Panel/PanelSide";
import { DueText } from "@/common/components/Panel/DueText";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import {
  LINK_CLASS,
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
  TEXT_QUIET,
} from "@/common/components/Panel/panelStyle";
import { formatEventTime } from "@/common/utils/dueText";
import { formatDateOnly, parseServerDateTime } from "@/common/utils/formatDate";
import { useGetCategory } from "@/features/category/hooks/useGetCategory";
import ImageModal from "@/features/product/components/ImageModal";
import ProductDescription from "@/features/product/components/ProductDescription";
import ProductThumb from "@/features/product/components/ProductThumb";
import { PRODUCT_GROUP_BUY_STATUS } from "@/features/product/constants/params";
import type {
  AdminProductDetail,
  ProductChange,
} from "@/features/product/services/productService";
import { displayStatusText } from "@/features/product/utils/displayStatus";
import { latestHide } from "@/features/product/utils/latestHide";
import { useState } from "react";
import { Link } from "react-router-dom";

interface Viewer {
  urls: Array<string>;
  index: number;
}

interface ChangeImage {
  url: string;
  mark: ProductChange["images"][number]["type"] | null;
}

interface ChangeView {
  label: string;
  before: string | null;
  after: string | null;
  images?: Record<"before" | "after", Array<ChangeImage>>;
}

/** 상품 설명은 HTML로 온다 — 글만 견준다 */
const plainText = (html: string | null) =>
  html === null
    ? null
    : (new DOMParser()
        .parseFromString(html, "text/html")
        .body.textContent?.trim() ?? "");

/**
 * 서버는 빠지고 더해진 이미지만 준다. 상품 이미지는 지금 이미지를 함께 놓아 전체가 어떻게 바뀌었는지 보인다.
 * 뺀 이미지가 몇 번째였는지는 몰라 맨 뒤에 놓는다.
 */
function toChangeImages(
  { field, images }: ProductChange,
  currentUrls: Array<string>
): ChangeView["images"] {
  const changed = images.map(({ type, url }) => ({ url, mark: type }));
  const removed = changed.filter(({ mark }) => mark === "REMOVED");
  const added = changed.filter(({ mark }) => mark === "ADDED");
  if (field !== "IMAGES") return { before: removed, after: added };

  const isAdded = (url: string) => added.some((image) => image.url === url);
  return {
    before: [
      ...currentUrls
        .filter((url) => !isAdded(url))
        .map((url) => ({ url, mark: null })),
      ...removed,
    ],
    after: currentUrls.map((url) => ({
      url,
      mark: isAdded(url) ? "ADDED" : null,
    })),
  };
}

/** 옵션 · 고시는 달라진 줄마다 「고시 · 전성분」처럼 나눠 적는다 */
function toChangeViews(
  change: ProductChange,
  currentUrls: Array<string>
): Array<ChangeView> {
  const { field, label, before, after, rows, images } = change;
  if (rows.length > 0) {
    const prefix = field === "NOTICE" ? "고시" : "옵션";
    return rows.map((row) => ({ ...row, label: `${prefix} · ${row.label}` }));
  }
  const toText =
    field === "DESCRIPTION" ? plainText : (text: string | null) => text;
  const [from, to] = [toText(before), toText(after)];
  return [
    ...(from !== to ? [{ label, before: from, after: to }] : []),
    ...(images.length > 0
      ? [
          {
            label,
            before: null,
            after: null,
            images: toChangeImages(change, currentUrls),
          },
        ]
      : []),
  ];
}

/** 시안 A2 — 브랜드가 고친 내용(전 · 후) */
function ChangesSection(props: {
  changes: Array<ProductChange> | null;
  /** 지금 상품 이미지 */
  currentUrls: Array<string>;
  onOpenImage: (viewer: Viewer) => void;
}) {
  const { changes, currentUrls, onOpenImage } = props;
  const views =
    changes?.flatMap((change) => toChangeViews(change, currentUrls)) ?? [];

  return (
    <PanelSection title="브랜드가 고친 내용">
      {views.length === 0 ? (
        <p className="break-keep text-[13px] leading-5 text-sz-n-600">
          {changes
            ? "미진열한 때와 달라진 것이 없습니다"
            : "미진열한 때의 정보가 남아 있지 않습니다. 아래 상품 정보를 확인해 주세요."}
        </p>
      ) : (
        <dl className="mt-2 text-[13px] leading-5">
          {views.map((view, viewIndex) => (
            <div key={viewIndex} className="mb-2.5 last:mb-0">
              <dt className="text-[12px] text-sz-n-600">{view.label}</dt>
              {(["before", "after"] as const).map((side) => {
                const isAfter = side === "after";
                const images = view.images?.[side];
                if (images?.length === 0) return null;
                return (
                  <dd
                    key={side}
                    className="mt-0.5 grid grid-cols-[36px_minmax(0,1fr)] break-keep"
                  >
                    <span className="text-sz-n-600">
                      {isAfter ? "후" : "전"}
                    </span>
                    {images ? (
                      <div className="mb-1 mt-0.5 flex flex-wrap gap-1.5">
                        {images.map((image, index) => (
                          <ProductThumb
                            key={image.url}
                            url={image.url}
                            index={index}
                            size={56}
                            mark={image.mark}
                            isOrderUnknown={!isAfter}
                            onOpen={() =>
                              onOpenImage({
                                urls: images.map((item) => item.url),
                                index,
                              })
                            }
                          />
                        ))}
                      </div>
                    ) : (
                      <span
                        className={`whitespace-pre-line [overflow-wrap:anywhere] ${
                          isAfter
                            ? "font-semibold text-sz-n-900"
                            : "text-sz-n-600"
                        }`}
                      >
                        {view[side] || "없음"}
                      </span>
                    )}
                  </dd>
                );
              })}
            </div>
          ))}
        </dl>
      )}
    </PanelSection>
  );
}

/** 미진열 사유 — 재검토 대기면 브랜드 수정일과 결정 기한까지 */
function HideReasonSection(props: { detail: AdminProductDetail }) {
  const { detail } = props;
  const isReview = detail.displayStatus === "PENDING_REVIEW";
  const hide = latestHide(detail);
  const fixedAt = detail.processingHistory?.find(
    (item) =>
      item.historyType === "PRODUCT_INFO_UPDATED" ||
      item.historyType === "PENDING_REVIEW"
  )?.createdAt;

  if (!hide && !isReview) return null;

  return (
    <PanelSection title="미진열 사유">
      <KvList labelWidth={116}>
        {hide?.reason && <KvRow label="사유">{hide.reason}</KvRow>}
        {hide?.detail && <KvRow label="상세 사유">{hide.detail}</KvRow>}
        {hide?.at && (
          <KvRow label="처리">
            {[formatEventTime(hide.at), hide.actor].filter(Boolean).join(" · ")}
          </KvRow>
        )}
        {isReview && fixedAt && (
          <KvRow label="브랜드 수정">
            {parseServerDateTime(fixedAt).format("MM.DD")}
          </KvRow>
        )}
        {isReview && (
          <KvRow label="결정 기한">
            <DueText dueAt={detail.reviewDueAt} isFull />
          </KvRow>
        )}
      </KvList>
    </PanelSection>
  );
}

function OptionsSection(props: { detail: AdminProductDetail }) {
  const { detail } = props;
  const variants = detail.variants ?? [];

  return (
    <PanelSection title="옵션 · 재고">
      {variants.length === 0 ? (
        <p className="text-[13px] leading-5 text-sz-n-600">
          등록된 옵션이 없습니다
        </p>
      ) : (
        <table className="w-full border-collapse text-[13px]">
          <thead className="text-[12px] text-sz-n-600">
            <tr className="[&_th]:pb-1 [&_th]:pt-0.5 [&_th]:font-normal">
              <th className="text-left">옵션</th>
              <th className="text-right">옵션가</th>
              <th className="w-16 text-right">재고</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {variants.map((variant) => {
              // 서버는 옵션가가 더해진 판매가를 준다 — 정가와의 차이로 되돌린다
              const extra = variant.regularPrice - detail.regularPrice;
              return (
                <tr
                  key={variant.variantId}
                  className="[&_td]:border-t [&_td]:border-sz-n-100 [&_td]:py-[5px]"
                >
                  <td className="break-keep pr-2">{variant.name || "기본"}</td>
                  <td className="whitespace-nowrap text-right">
                    {extra === 0
                      ? "정가"
                      : `${extra > 0 ? "+" : "-"}${Math.abs(extra).toLocaleString()}원`}
                  </td>
                  <td className="whitespace-nowrap text-right">
                    {variant.stock === 0
                      ? "품절"
                      : variant.stock.toLocaleString()}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </PanelSection>
  );
}

/** 「미진열 · 표시·광고 위반 의심」 — 브랜드가 일으킨 이력은 서버가 이름을 비워 보내 브랜드명으로 채운다 */
function toHistoryEntries(detail: AdminProductDetail): Array<HistoryEntry> {
  return (detail.processingHistory ?? []).map((item) => ({
    key: item.historyId,
    label:
      (item.historyType === "HIDDEN" || item.historyType === "HIDE_KEPT") &&
      item.hideReason
        ? `${item.historyType === "HIDDEN" ? "미진열" : "미진열 유지"} · ${item.hideReason.reasonDescription}`
        : item.title,
    at: item.createdAt,
    actor: item.processorName ?? detail.marketName,
  }));
}

const ACTION_NOTE: Partial<
  Record<AdminProductDetail["displayStatus"], string>
> = {
  HIDDEN: "브랜드가 고치면 재검토 대기로 바뀝니다",
  HIDE_REQUEST: "브랜드가 요청하면 다시 진열합니다",
};

interface ProductSummaryProps {
  detail: AdminProductDetail | undefined;
  /** 상세 응답에는 수정일이 없어 목록 줄에서 받는다 */
  modifiedAt: string | null | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  isSubmitting: boolean;
  onHide: () => void;
  onKeepHidden: () => void;
  onRelist: () => void;
}

/** 시안 04 오른쪽 칸 — 상세 화면 없이 여기서 보고 처리한다 */
export default function ProductSummary(props: ProductSummaryProps) {
  const {
    detail,
    modifiedAt,
    isLoading,
    isError,
    onRetry,
    isSubmitting,
    onHide,
    onKeepHidden,
    onRelist,
  } = props;
  const [viewer, setViewer] = useState<Viewer | null>(null);
  const { categoryMap } = useGetCategory(!!detail?.noticeTypeOverridden);
  const defaultNotice =
    detail && categoryMap?.byId.get(detail.categoryId)?.notice;

  if (!detail) {
    return (
      <PanelSide>
        {isLoading ? (
          <PanelEmpty>불러오는 중…</PanelEmpty>
        ) : isError ? (
          <PanelEmpty
            title="상품을 불러오지 못했습니다"
            action={
              <button type="button" className={PANEL_BTN} onClick={onRetry}>
                다시 불러오기
              </button>
            }
          >
            잠시 뒤 다시 시도해 주세요
          </PanelEmpty>
        ) : (
          <PanelEmpty>
            왼쪽에서 상품을 고르면
            <br />
            여기에 요약이 나옵니다
          </PanelEmpty>
        )}
      </PanelSide>
    );
  }

  const isDeleted = detail.deletedAt !== null;
  const isDisplayed = detail.displayStatus === "DISPLAY";
  const isReview = detail.displayStatus === "PENDING_REVIEW";
  const isQuiet =
    isDeleted || isDisplayed || detail.displayStatus === "HIDE_REQUEST";
  const images = [
    detail.representativeImageUrl,
    ...(detail.coverImageUrls ?? []),
  ].filter((url): url is string => !!url);

  return (
    <PanelSide>
      <PanelSideHeader
        title={detail.name}
        meta={
          <>
            <span
              className={isQuiet ? TEXT_QUIET : "font-semibold text-sz-n-900"}
            >
              {displayStatusText(detail.displayStatus, detail.deletedAt)}
            </span>
            {" · "}
            <Link to={`/market/list/${detail.marketId}`} className={LINK_CLASS}>
              {detail.marketName} ↗
            </Link>
            {" · "}
            <span className="whitespace-nowrap">
              {detail.productNumber}
              <CopyButton text={detail.productNumber} />
            </span>
          </>
        }
      />

      <PanelSideBody key={detail.productId}>
        {!isDeleted && isReview && (
          <ChangesSection
            changes={detail.changes}
            currentUrls={images}
            onOpenImage={setViewer}
          />
        )}
        {!isDeleted && !isDisplayed && <HideReasonSection detail={detail} />}

        <PanelSection title="상품 이미지">
          {images.length === 0 ? (
            <p className="text-[13px] leading-5 text-sz-n-600">
              등록된 이미지가 없습니다
            </p>
          ) : (
            <div className="mt-1 grid grid-cols-[repeat(4,minmax(0,76px))] gap-2">
              {images.map((url, index) => (
                <ProductThumb
                  key={url}
                  url={url}
                  index={index}
                  size={76}
                  onOpen={() => setViewer({ urls: images, index })}
                />
              ))}
            </div>
          )}
        </PanelSection>

        <PanelSection title="기본 정보">
          <KvList labelWidth={116}>
            <KvRow label="정가">{detail.regularPrice.toLocaleString()}원</KvRow>
            <KvRow label="카테고리">
              {detail.categoryPath.join(" › ") || detail.categoryName || "없음"}
              {detail.categoryLegacy && (
                <small className="block text-[12px] text-sz-warning-text">
                  옛 카테고리 · 새 소분류로 옮겨야 합니다
                </small>
              )}
            </KvRow>
            <KvRow label="공구">
              {detail.groupBuyStatus === "NOT_CONNECTED"
                ? "연결된 공구 없음"
                : PRODUCT_GROUP_BUY_STATUS[detail.groupBuyStatus]}
            </KvRow>
            <KvRow label="브랜드상품코드">
              {detail.sellerProductCode || (
                <span className={TEXT_QUIET}>없음</span>
              )}
            </KvRow>
            <KvRow label={modifiedAt ? "등록 · 수정" : "등록"}>
              {formatDateOnly(detail.createdAt)}
              {modifiedAt && ` · ${formatDateOnly(modifiedAt)}`}
            </KvRow>
          </KvList>
        </PanelSection>

        <OptionsSection detail={detail} />

        <PanelSection title="상품 설명">
          <ProductDescription description={detail.description} />
        </PanelSection>

        <PanelSection
          title="상품 정보 제공 고시"
          note={`${detail.noticeTypeLabel} 양식${
            detail.noticeTypeOverridden
              ? ` · 브랜드가 직접 고름${defaultNotice ? `(기본은 ${defaultNotice.label})` : ""}`
              : ""
          }`}
        >
          <KvList labelWidth={116}>
            {/* 양식 22종 — 칸 이름과 순서는 서버가 내린다. 적은 칸만 온다 */}
            {detail.productNoticeItems.map((item) => (
              <KvRow key={item.key} label={item.label}>
                {item.value}
              </KvRow>
            ))}
            <KvRow label="단순 변심 반품">
              {detail.withdrawalRestrictionNotice
                ? "개봉하거나 사용하면 불가"
                : "가능"}
            </KvRow>
          </KvList>
        </PanelSection>

        <HistorySection items={toHistoryEntries(detail)} />
      </PanelSideBody>

      {!isDeleted && (
        <PanelActions note={ACTION_NOTE[detail.displayStatus]}>
          {isDisplayed && (
            <button type="button" className={PANEL_BTN} onClick={onHide}>
              미진열 처리
            </button>
          )}
          {isReview && (
            <button type="button" className={PANEL_BTN} onClick={onKeepHidden}>
              미진열 유지
            </button>
          )}
          {!isDisplayed && (
            <button
              type="button"
              className={isReview ? PANEL_BTN_PRIMARY : PANEL_BTN}
              disabled={isSubmitting}
              onClick={onRelist}
            >
              다시 진열
            </button>
          )}
        </PanelActions>
      )}

      {viewer && (
        <ImageModal
          title={detail.name}
          urls={viewer.urls}
          index={viewer.index}
          onIndexChange={(index) => setViewer({ ...viewer, index })}
          onClose={() => setViewer(null)}
        />
      )}
    </PanelSide>
  );
}
