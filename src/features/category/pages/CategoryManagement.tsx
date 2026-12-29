import {
  CATEGORY_QUERY_KEY,
  useGetCategory,
} from "@/features/category/hooks/useGetCategory";
import CategoryCollapse from "@/features/category/components/CategoryCollapse/CategoryCollapse";
import MoveProductsModal from "@/features/category/components/MoveProductsModal/MoveProductsModal";
import { useCallback, useState, useEffect } from "react";
import {
  categoryService,
  type Category,
  type CategoryFilter,
} from "@/features/category/services/categoryService";
import { Button } from "@/components/ui/button";
import { PlusIcon } from "lucide-react";
import {
  usePromiseQueue,
  type ResolvePayload,
} from "@/common/hooks/usePromiseQueue/usePromiseQueue";

import {
  getCategoryOrder,
  getNewCategoryName,
} from "@/features/category/utils/category";
import { nanoid } from "nanoid";
import toast from "@/common/lib/toast";
import { queryClient } from "@/common/lib/queryClient";
import type { Filter } from "@/features/filter/services/filterService";

export default function CategoryManagement() {
  const { data: categories } = useGetCategory();
  const [localCategories, setLocalCategories] = useState<Array<Category>>([]);

  const [lastIdMapping, setLastIdMapping] =
    useState<Map<number | string, number | string>>();

  const [moveSource, setMoveSource] = useState<Category | null>(null);
  const [isMoving, setIsMoving] = useState(false);

  useEffect(() => {
    if (categories) {
      setLocalCategories(categories);
    }
  }, [categories]);

  // create 시 임시 parentId 를 실제 parentId 로 변경
  const resolvePayload: ResolvePayload<Category> = useCallback(
    (payload: Category, idMapping: Map<string | number, string | number>) => {
      const actualParentId = idMapping.get(
        payload.parentId as string
      ) as number;

      if (payload.parentId && actualParentId) {
        return {
          ...payload,
          parentId: actualParentId,
        };
      }
      return payload;
    },
    []
  );

  const { update, queue, create, execute, remove, isLoading } =
    usePromiseQueue<Category>({
      originData: categories,
      keyString: "categoryId",
      endpoint: "/admin/categories",
      resolvePayload,
    });

  const handleChange = useCallback(
    (updatedItems: Array<Category>, changedItems: Array<Category>) => {
      setLocalCategories(updatedItems);
      const processedChangedItem = changedItems.map((item) => ({
        ...item,
        filters: item.filters?.map((filter: Filter | CategoryFilter) => {
          if ("filterId" in filter) {
            return {
              filterId: filter.filterId,
              selectedValueIds: filter.selectedValueIds,
            };
          }
          if ("id" in filter) {
            return {
              filterId: filter.id,
              selectedValueIds: filter.values.map((value) => value.id),
            };
          }
        }),
      })) as Array<Category>;

      processedChangedItem.forEach(update);
    },
    [update]
  );

  const addCategory = useCallback(
    (category: Category) => {
      setLocalCategories((prev) => [...prev, category]);
      create(category);
    },
    [create]
  );

  const handleClickAddCategory = useCallback(() => {
    const newCategory: Category = {
      name: getNewCategoryName(localCategories, undefined, 1),
      order: getCategoryOrder(localCategories),
      iconUrl: "",
      parentId: undefined,
      categoryId: nanoid(),
    };
    addCategory(newCategory);
  }, [addCategory, localCategories]);

  const handleRemove = useCallback(
    (category: Category) => {
      setLocalCategories((prev) =>
        prev.filter((item) => item.categoryId !== category.categoryId)
      );
      const removeArr: Array<Category> = [];

      // 말단 노드부터 순서대로 쌓이도록
      const loop = (category: Category) => {
        const children = localCategories.filter(
          (c) => c.parentId === category.categoryId
        );

        children.forEach(loop);

        removeArr.push(category);
      };

      loop(category);
      removeArr.forEach(remove);
    },
    [localCategories, remove]
  );

  const handleClickSave = useCallback(async () => {
    const result = await execute();

    // idMapping을 CategoryCollapse에 전달하여 UI 상태 동기화
    if (result?.idMapping && result.idMapping.size > 0) {
      setLastIdMapping(result.idMapping);
    }

    queryClient.invalidateQueries({ queryKey: CATEGORY_QUERY_KEY });
    toast.success("정상적으로 저장되었습니다.");
  }, [execute]);

  const handleAddChildCategory = useCallback(
    (category: Category, depth: number) => {
      const newCategory: Category = {
        name: getNewCategoryName(localCategories, category.categoryId, depth),
        order: getCategoryOrder(localCategories, category.categoryId),
        iconUrl: "",
        parentId: category.categoryId,
        categoryId: nanoid(),
      };

      addCategory(newCategory);
    },
    [addCategory, localCategories]
  );

  // 옛 카테고리 상품 옮기기(12-22) — [저장] 대기열과 달리 바로 반영된다. 옮긴 뒤 목록을 다시 읽으면 저장하지 않은 변경이
  // 화면에서 사라지므로 대기열이 비어 있을 때만 연다
  const handleClickMoveProducts = useCallback(
    (category: Category) => {
      if (queue.length > 0) {
        toast.error("저장하지 않은 변경이 있습니다. 먼저 저장해 주세요.");
        return;
      }
      setMoveSource(category);
    },
    [queue.length]
  );

  const handleMoveProducts = useCallback(
    async (targetCategoryId: number) => {
      if (!moveSource) {
        return;
      }
      setIsMoving(true);
      try {
        const { movedCount } = await categoryService.moveProducts(
          Number(moveSource.categoryId),
          targetCategoryId
        );
        toast.success(`상품 ${movedCount}개를 옮겼습니다.`);
        setMoveSource(null);
        queryClient.invalidateQueries({ queryKey: CATEGORY_QUERY_KEY });
      } catch {
        // 안내는 공용 토스트가 한다 — 창은 열어 두고 다시 고르게 한다
      } finally {
        setIsMoving(false);
      }
    },
    [moveSource]
  );

  if (!categories) {
    return <div>Loading...</div>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-row justify-end gap-2 items-center">
        <Button
          onClick={handleClickAddCategory}
          variant={"outline"}
          className="w-fit"
        >
          카테고리 추가
          <PlusIcon className="w-fit" />
        </Button>
        <Button
          onClick={handleClickSave}
          disabled={queue.length === 0}
          variant="default"
          className="w-fit"
          isLoading={isLoading}
        >
          저장
        </Button>
      </div>
      <CategoryCollapse
        onRemove={handleRemove}
        onChange={handleChange}
        onAddChild={handleAddChildCategory}
        onMoveProducts={handleClickMoveProducts}
        items={localCategories}
        idMapping={lastIdMapping}
      />
      {moveSource && (
        <MoveProductsModal
          source={moveSource}
          categories={categories}
          isPending={isMoving}
          onClose={() => setMoveSource(null)}
          onConfirm={handleMoveProducts}
        />
      )}
    </div>
  );
}
