import {
  BackButton,
  PageTitleBar,
  PanelSearch,
  type FromListState,
} from "@/common/components/Panel/PageTitleBar";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import {
  FOCUS_RING_INSET,
  PANEL_BTN,
} from "@/common/components/Panel/panelStyle";
import { NOTICE_LABEL } from "@/features/category/constants/notice";
import { useGetCategory } from "@/features/category/hooks/useGetCategory";
import type { Category } from "@/features/category/services/categoryService";
import { PRODUCT_LIST_PATH } from "@/features/product/constants/params";
import { NOTICE_FIELDS } from "@/features/product/mocks/categoryNoticeMock";
import { cn } from "@/lib/utils";
import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import toast from "@/common/lib/toast";
import { useLocation, useNavigate } from "react-router-dom";

function Column(props: { head: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-col border-l border-sz-n-200 first:border-l-0">
      <div className="shrink-0 border-b border-sz-n-200 bg-sz-n-100 px-4 py-2.5 text-[11px] font-medium text-sz-n-600">
        {props.head}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{props.children}</div>
    </div>
  );
}

function Item(props: {
  isOn: boolean;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) {
  const { isOn, onClick, className, children } = props;

  return (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={onClick}
      className={cn(
        "flex w-full cursor-pointer items-center justify-between border-b border-sz-n-100 px-4 py-[11px] text-left text-[13px]",
        FOCUS_RING_INSET,
        isOn
          ? "bg-sz-accent-50 font-semibold text-sz-accent-600"
          : "text-sz-n-700 hover:bg-sz-n-50",
        className
      )}
    >
      {children}
    </button>
  );
}

interface CategoryNode {
  id: Category["categoryId"];
  name: string;
  notice: Category["notice"];
  children: Array<CategoryNode>;
}

/** 시안 G1 — 카테고리와 고시 양식 표(보기 전용). 상품 목록 제목 옆 링크로 연다 */
export default function CategoryNotice() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { categoryMap, isError, refetch } = useGetCategory();
  const [keyword, setKeyword] = useState("");
  const [picked, setPicked] = useState<Array<CategoryNode["id"]>>([]);

  const tree = useMemo(() => {
    if (!categoryMap) return null;
    const build = (category: Category): CategoryNode => ({
      id: category.categoryId,
      name: category.name,
      notice: category.notice,
      children: (categoryMap.byParentId.get(category.categoryId) ?? [])
        .filter((child) => !child.legacy)
        .map(build),
    });
    return categoryMap.mainCategories
      .filter((category) => !category.legacy)
      .map(build);
  }, [categoryMap]);

  const main = tree?.find((node) => node.id === picked[0]) ?? tree?.[0];
  const middle =
    main?.children.find((node) => node.id === picked[1]) ?? main?.children[0];
  const leaf =
    middle?.children.find((node) => node.id === picked[2]) ??
    middle?.children[0];
  const notice = leaf?.notice;
  const fields = notice && NOTICE_FIELDS[notice.type];
  const hasNotice =
    tree?.some((a) =>
      a.children.some((b) => b.children.some((c) => c.notice))
    ) ?? false;
  const leafGrid = hasNotice
    ? "grid grid-cols-[minmax(0,1fr)_118px_118px]"
    : "";

  const leafCount = (node: CategoryNode) =>
    node.children.reduce((sum, child) => sum + child.children.length, 0);
  const middleCount =
    tree?.reduce((sum, node) => sum + node.children.length, 0) ?? 0;
  const smallCount = tree?.reduce((sum, node) => sum + leafCount(node), 0) ?? 0;

  /** 이름이 맞는 소분류로 바로 간다. 같은 검색어로 다시 누르면 다음 것으로 */
  const handleSearch = (value: string) => {
    setKeyword(value);
    if (!value || !tree) return;
    const matches = tree.flatMap((a) =>
      a.children.flatMap((b) =>
        b.children
          .filter((c) => c.name.includes(value))
          .map((c) => [a.id, b.id, c.id])
      )
    );
    if (matches.length === 0) {
      toast.error(`「${value}」에 맞는 소분류가 없습니다.`);
      return;
    }
    const current = matches.findIndex((path) => path[2] === leaf?.id);
    setPicked(matches[(current + 1) % matches.length]);
  };

  return (
    <>
      <PageTitleBar
        title="카테고리 · 고시 양식"
        back={
          <BackButton
            label="상품 목록으로"
            onClick={() =>
              navigate(
                `${PRODUCT_LIST_PATH}${(state as FromListState | null)?.listSearch ?? ""}`
              )
            }
          />
        }
      />
      <div className="flex min-h-[480px] w-full min-w-[962px] flex-1 flex-col overflow-hidden rounded-[8px] border border-sz-n-200 bg-white">
        <div className="flex shrink-0 items-center gap-3.5 border-b border-sz-n-200 px-4 py-3 text-[12px] text-sz-n-600 [&_b]:font-semibold [&_b]:text-sz-n-900">
          <span className="whitespace-nowrap">
            대분류 <b>{tree?.length ?? "–"}</b> · 중분류{" "}
            <b>{tree ? middleCount : "–"}</b> · 소분류{" "}
            <b>{tree ? smallCount : "–"}</b>
            {hasNotice && (
              <>
                {" "}
                · 고시 양식 <b>{Object.keys(NOTICE_LABEL).length}</b>종
              </>
            )}
          </span>
          <span className="mr-auto">
            보기 전용입니다. 이름 · 순서 · 양식을 바꾸려면 개발팀에 요청합니다.
          </span>
          <PanelSearch
            keyword={keyword}
            ariaLabel="소분류 검색"
            placeholder="소분류 이름 검색"
            width={200}
            onSearch={handleSearch}
          />
        </div>

        {!tree || tree.length === 0 ? (
          <PanelEmpty
            title={
              isError
                ? "카테고리를 불러오지 못했습니다"
                : tree
                  ? "카테고리가 없습니다"
                  : undefined
            }
            action={
              isError && (
                <button
                  type="button"
                  className={PANEL_BTN}
                  onClick={() => refetch()}
                >
                  다시 불러오기
                </button>
              )
            }
          >
            {isError ? "잠시 뒤 다시 시도해 주세요" : !tree && "불러오는 중…"}
          </PanelEmpty>
        ) : (
          <div className="grid min-h-0 flex-1 grid-cols-[190px_200px_minmax(0,1fr)_300px] grid-rows-[minmax(0,1fr)]">
            <Column
              head={
                <span className="flex justify-between">
                  <span>대분류</span>
                  <span>소분류 수</span>
                </span>
              }
            >
              {tree.map((node) => (
                <Item
                  key={node.id}
                  isOn={node.id === main?.id}
                  onClick={() => setPicked([node.id])}
                >
                  {node.name}
                  <span className="text-[11px] font-normal text-sz-n-500">
                    {leafCount(node)}
                  </span>
                </Item>
              ))}
            </Column>
            <Column
              head={
                <span className="flex justify-between">
                  <span>중분류</span>
                  <span>소분류 수</span>
                </span>
              }
            >
              {main?.children.map((node) => (
                <Item
                  key={node.id}
                  isOn={node.id === middle?.id}
                  onClick={() => setPicked([main.id, node.id])}
                >
                  {node.name}
                  <span className="text-[11px] font-normal text-sz-n-500">
                    {node.children.length}
                  </span>
                </Item>
              ))}
            </Column>
            <Column
              head={
                <span className={leafGrid}>
                  <span>소분류</span>
                  {hasNotice && (
                    <>
                      <span>기본 고시 양식</span>
                      <span>바꿀 수 있는 양식</span>
                    </>
                  )}
                </span>
              }
            >
              {main &&
                middle?.children.map((node) => {
                  const info = node.notice;
                  const alternative = info?.alternativeType;
                  return (
                    <Item
                      key={node.id}
                      isOn={node.id === leaf?.id}
                      onClick={() => setPicked([main.id, middle.id, node.id])}
                      className={leafGrid}
                    >
                      <span>{node.name}</span>
                      {info && (
                        <>
                          <span className="text-[12px] font-normal text-sz-n-700">
                            {info.label}
                          </span>
                          <span
                            className={cn(
                              "text-[12px] font-normal",
                              alternative ? "text-sz-n-700" : "text-sz-n-500"
                            )}
                          >
                            {alternative ? NOTICE_LABEL[alternative] : "—"}
                          </span>
                        </>
                      )}
                    </Item>
                  );
                })}
            </Column>
            <Column
              head={
                notice ? (
                  <span className="flex justify-between">
                    <span>{notice.label} 양식</span>
                    {fields && (
                      <span>
                        {fields.length}칸 · 필수{" "}
                        {fields.filter((field) => field.isRequired).length}칸
                      </span>
                    )}
                  </span>
                ) : (
                  "고시 양식"
                )
              }
            >
              {fields ? (
                <ul className="px-4 pb-4 pt-1.5">
                  {fields.map((field) => (
                    <li
                      key={field.label}
                      className="flex justify-between gap-2.5 border-b border-sz-n-100 py-2 text-[12px] text-sz-n-900 last:border-b-0"
                    >
                      {field.label}
                      <span
                        className={cn(
                          "shrink-0 text-[11px]",
                          field.isRequired
                            ? "font-medium text-sz-n-700"
                            : "text-sz-n-500"
                        )}
                      >
                        {field.isRequired ? "필수" : "해당할 때"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="break-keep px-4 py-4 text-[12px] leading-[1.6] text-sz-n-600">
                  {notice
                    ? "이 양식에 적어야 할 칸을 보여 주는 기능은 준비 중입니다."
                    : "소분류마다 정해진 고시 양식과 적어야 할 칸을 보여 주는 기능은 준비 중입니다."}
                </p>
              )}
            </Column>
          </div>
        )}
      </div>
    </>
  );
}
