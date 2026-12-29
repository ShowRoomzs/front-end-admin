import { FAQ_KEYS } from "@/features/faq/constants/params";
import { faqService } from "@/features/faq/services/faqService";
import type { Faq, FaqRequest } from "@/features/faq/types/faq";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

export interface FaqGroup {
  category: string;
  name: string;
  faqs: Array<Faq>;
}

/** 소비자 앱에 보이는 차례대로 분류별로 묶는다. 검색은 받아 둔 질문과 답변에서 한다 */
export function useFaqGroups(keyword: string) {
  const categories = useQuery({
    queryKey: FAQ_KEYS.CATEGORIES,
    queryFn: faqService.getCategories,
    staleTime: Infinity,
  });
  const list = useQuery({
    queryKey: FAQ_KEYS.LIST,
    queryFn: faqService.getAllFaqs,
  });

  const groups = useMemo<Array<FaqGroup>>(() => {
    if (!categories.data || !list.data) return [];
    const word = keyword.toLowerCase();
    const all = categories.data.map((category) => ({
      category: category.key,
      name: category.description,
      faqs: list.data
        .filter(
          (faq) =>
            faq.category === category.key &&
            (!word ||
              `${faq.question}\n${faq.answer}`.toLowerCase().includes(word))
        )
        .sort((a, b) => a.displayOrder - b.displayOrder),
    }));
    return word ? all.filter((group) => group.faqs.length > 0) : all;
  }, [categories.data, list.data, keyword]);

  return {
    groups,
    categories: categories.data ?? [],
    isLoading: categories.isPending || list.isPending,
    isError: categories.isError || list.isError,
    refetch: () => {
      if (categories.isError) void categories.refetch();
      if (list.isError) void list.refetch();
    },
  };
}

/** 등록(`faqId` 없음) · 수정. 새 목록까지 받은 뒤 끝난다 */
export function useSaveFaq() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { faqId: number | null; body: FaqRequest }) => {
      const { faqId, body } = input;
      if (faqId === null) await faqService.createFaq(body);
      else await faqService.updateFaq(faqId, body);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: FAQ_KEYS.LIST }),
  });
}

export function useDeleteFaq() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: faqService.deleteFaq,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: FAQ_KEYS.LIST }),
  });
}

/** 놓는 즉시 옮겨 보이고, 저장하지 못하면 원래 순서로 되돌린다 */
export function useReorderFaqs() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (faqIds: Array<number>) =>
      faqService.reorderFaqs(
        faqIds.map((faqId, index) => ({ faqId, displayOrder: index + 1 }))
      ),
    // 화살표로 잇달아 옮겨도 차례대로 저장한다
    scope: { id: "faq-reorder" },
    onMutate: async (faqIds) => {
      await queryClient.cancelQueries({ queryKey: FAQ_KEYS.LIST });
      const previous = queryClient.getQueryData<Array<Faq>>(FAQ_KEYS.LIST);
      queryClient.setQueryData<Array<Faq>>(FAQ_KEYS.LIST, (faqs) =>
        faqs?.map((faq) => {
          const index = faqIds.indexOf(faq.id);
          return index < 0 ? faq : { ...faq, displayOrder: index + 1 };
        })
      );
      return { previous };
    },
    onError: (_error, _faqIds, context) => {
      queryClient.setQueryData(FAQ_KEYS.LIST, context?.previous);
      void queryClient.invalidateQueries({ queryKey: FAQ_KEYS.LIST });
    },
  });
}
