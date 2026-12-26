import { ModalShell } from "@/common/components/ModalShell/ModalShell";
import { MODAL_SELECT_CHEVRON_STYLE } from "@/common/constants";
import {
  MLabel,
  MODAL_SELECT_CLASS,
  ModalWarn,
} from "@/features/contract/components/modals/ModalParts";
import Btn from "@/features/contract/components/shared/Btn";
import type { Category } from "@/features/category/services/categoryService";
import { useState } from "react";

interface MoveProductsModalProps {
  source: Category;
  categories: Array<Category>;
  isPending: boolean;
  onClose: () => void;
  onConfirm: (targetCategoryId: number) => void;
}

const DEPTH_LABEL = ["대분류", "중분류", "소분류"];

/**
 * 옛 카테고리 상품 옮기기(12-22) — 대 · 중 · 소를 차례로 골라 하위가 없는 새 분류까지 내려가야 옮길 수 있다
 * (서버 CATEGORY_NOT_SELECTABLE과 같은 규칙). 옛 카테고리는 목적지 목록에서 뺀다.
 */
export default function MoveProductsModal(props: MoveProductsModalProps) {
  const { source, categories, isPending, onClose, onConfirm } = props;
  /** 단계마다 고른 카테고리 id */
  const [path, setPath] = useState<Array<string>>([]);

  const childrenOf = (parentId: string | null) =>
    categories
      .filter(
        (category) =>
          !category.legacy &&
          category.categoryId !== source.categoryId &&
          (category.parentId?.toString() ?? null) === parentId
      )
      .sort((a, b) => a.order - b.order);

  // 고른 데까지의 선택지 + 다음 단계 — 하위가 없으면 끝(소분류)이다
  const levels: Array<Array<Category>> = [childrenOf(null)];
  path.forEach((id) => {
    const children = childrenOf(id);
    if (children.length > 0) {
      levels.push(children);
    }
  });
  const lastId = path[path.length - 1];
  const isLeafSelected =
    lastId !== undefined && childrenOf(lastId).length === 0;

  const select = (depth: number, value: string) =>
    setPath((prev) => [...prev.slice(0, depth), ...(value ? [value] : [])]);

  return (
    <ModalShell
      isOpen
      title="상품 옮기기"
      width={440}
      onClose={onClose}
      bodyClassName="p-5 text-[12px] leading-[1.7] text-sz-n-700"
      footer={
        <>
          <Btn variant="secondary" onClick={onClose} disabled={isPending}>
            취소
          </Btn>
          <Btn
            variant="primary"
            disabled={!isLeafSelected}
            isLoading={isPending}
            onClick={() => onConfirm(Number(lastId))}
          >
            옮기기
          </Btn>
        </>
      }
    >
      <b className="font-semibold text-sz-n-900">{source.name}</b>에 남아 있는
      상품을 <b className="font-semibold">모두</b> 새 소분류로 옮깁니다.
      {levels.map((options, depth) => (
        <div key={depth}>
          <MLabel required>{DEPTH_LABEL[depth] ?? "하위 분류"}</MLabel>
          <select
            aria-label={DEPTH_LABEL[depth] ?? "하위 분류"}
            className={MODAL_SELECT_CLASS}
            style={MODAL_SELECT_CHEVRON_STYLE}
            value={path[depth] ?? ""}
            onChange={(event) => select(depth, event.target.value)}
          >
            <option value="">선택하세요</option>
            {options.map((option) => (
              <option key={option.categoryId} value={option.categoryId}>
                {option.name}
              </option>
            ))}
          </select>
        </div>
      ))}
      <ModalWarn>
        <b>한 번에 되돌리는 기능은 없습니다.</b> 공구에 연결된 상품도 함께
        옮겨지고, 상품에 적힌 고시 양식과 내용은 바뀌지 않습니다.
      </ModalWarn>
    </ModalShell>
  );
}
