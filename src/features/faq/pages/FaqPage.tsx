import { ActionDialog } from "@/common/components/Dialog/ActionDialog";
import {
  PageTitleBar,
  PanelSearch,
} from "@/common/components/Panel/PageTitleBar";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import {
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { useLeaveGuard } from "@/common/hooks/useLeaveGuard";
import { useListUrlState } from "@/common/hooks/useListUrlState";
import toast from "@/common/lib/toast";
import { getApiError } from "@/common/utils/apiError";
import FaqEditor from "@/features/faq/components/FaqEditor";
import FaqList from "@/features/faq/components/FaqList";
import { FAQ_KEYS, FAQ_URL_DEFAULTS } from "@/features/faq/constants/params";
import {
  useDeleteFaq,
  useFaqGroups,
  useSaveFaq,
} from "@/features/faq/hooks/useFaqQueries";
import type { Faq, FaqRequest } from "@/features/faq/types/faq";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

const EMPTY_FORM: FaqRequest = { category: "", question: "", answer: "" };

const isSame = (a: FaqRequest, b: FaqRequest) =>
  a.category === b.category &&
  a.question === b.question &&
  a.answer === b.answer;

/** FAQ 관리(시안 08) — 분류별 목록과 고치는 칸을 한 화면에 */
export default function FaqPage() {
  const { params, selectedParam, setParams, select } =
    useListUrlState(FAQ_URL_DEFAULTS);
  const { keyword } = params;
  const { groups, categories, isLoading, isError, refetch } =
    useFaqGroups(keyword);
  const queryClient = useQueryClient();
  const { mutate: save, isPending: isSaving } = useSaveFaq();
  const { mutate: remove, isPending: isDeleting } = useDeleteFaq();

  const [isCreating, setIsCreating] = useState(false);
  const [draft, setDraft] = useState<FaqRequest | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const faqs = groups.flatMap((group) => group.faqs);
  const selected =
    faqs.find((faq) => faq.id === selectedParam) ?? faqs[0] ?? null;
  const faq = isCreating ? null : selected;
  const saved: FaqRequest = faq
    ? { category: faq.category, question: faq.question, answer: faq.answer }
    : EMPTY_FORM;
  const value = draft ?? saved;
  const isDirty = draft !== null && !isSame(draft, saved);
  const { guard, leaveDialog } = useLeaveGuard(isDirty);

  const open = (faqId: number | null) => {
    setDraft(null);
    setIsCreating(false);
    select(faqId);
  };

  /** 다른 운영자가 먼저 지운 FAQ */
  const handleGone = () => {
    toast.info("다른 운영자가 지운 FAQ입니다.");
    open(null);
    void queryClient.invalidateQueries({ queryKey: FAQ_KEYS.LIST });
  };

  const handleSave = () => {
    const body: FaqRequest = {
      category: value.category,
      question: value.question.trim(),
      answer: value.answer.trim(),
    };
    save(
      { faqId: faq?.id ?? null, body },
      {
        onSuccess: () => {
          if (faq) {
            setDraft(null);
            toast.success("저장했습니다.");
            return;
          }
          // 등록 응답에 번호가 없다 — 고른 분류의 맨 위가 방금 등록한 것이다
          const created = (
            queryClient.getQueryData<Array<Faq>>(FAQ_KEYS.LIST) ?? []
          )
            .filter((item) => item.category === body.category)
            .sort((a, b) => a.displayOrder - b.displayOrder)[0];
          setDraft(null);
          setIsCreating(false);
          setParams({ keyword: "" }, created?.id ?? null);
          toast.success("FAQ를 등록했습니다.");
        },
        onError: (error) => {
          const { status, message } = getApiError(error);
          if (faq && status === 404) {
            handleGone();
            return;
          }
          toast.error(faq ? "저장하지 못했습니다." : "등록하지 못했습니다.", {
            description: message ?? "쓴 글은 그대로 있습니다.",
          });
        },
      }
    );
  };

  const handleDelete = (target: Faq) => {
    const index = faqs.findIndex((item) => item.id === target.id);
    const next = faqs[index + 1] ?? faqs[index - 1];
    remove(target.id, {
      onSuccess: () => {
        setIsDeleteOpen(false);
        open(next?.id ?? null);
        toast.success("삭제했습니다.");
      },
      onError: (error) => {
        const { status, message } = getApiError(error);
        if (status === 404) {
          setIsDeleteOpen(false);
          handleGone();
          return;
        }
        toast.error("삭제하지 못했습니다.", { description: message });
      },
    });
  };

  return (
    <>
      <PageTitleBar title="FAQ 관리">
        <PanelSearch
          key={keyword}
          keyword={keyword}
          placeholder="질문 · 답변 검색"
          ariaLabel="FAQ 검색"
          onSearch={(next) =>
            guard(() => {
              setDraft(null);
              setIsCreating(false);
              setParams({ keyword: next });
            })
          }
        />
        <button
          type="button"
          className={PANEL_BTN_PRIMARY}
          disabled={categories.length === 0}
          onClick={() =>
            guard(() => {
              setDraft(null);
              setIsCreating(true);
            })
          }
        >
          FAQ 등록
        </button>
      </PageTitleBar>
      <SplitPanel layout="editor">
        <PanelMain>
          {isLoading ? (
            <PanelEmpty>불러오는 중</PanelEmpty>
          ) : isError ? (
            <PanelEmpty
              title="불러오지 못했습니다"
              action={
                <button type="button" className={PANEL_BTN} onClick={refetch}>
                  다시 시도
                </button>
              }
            />
          ) : groups.length === 0 ? (
            <PanelEmpty>{`「${keyword}」에 맞는 FAQ가 없습니다`}</PanelEmpty>
          ) : (
            <FaqList
              groups={groups}
              keyword={keyword}
              selectedId={faq?.id ?? null}
              onSelect={(faqId) => {
                if (faqId !== faq?.id) guard(() => open(faqId));
              }}
            />
          )}
        </PanelMain>
        <PanelMain hasLeftLine>
          {(faq || isCreating) && (
            <FaqEditor
              key={faq?.id ?? "new"}
              faq={faq}
              categories={categories}
              value={value}
              isDirty={isDirty}
              isSaving={isSaving}
              onChange={setDraft}
              onCancel={() => {
                setDraft(null);
                setIsCreating(false);
              }}
              onSave={handleSave}
              onDelete={() => setIsDeleteOpen(true)}
            />
          )}
        </PanelMain>
      </SplitPanel>
      {isDeleteOpen && faq && (
        <ActionDialog
          title="FAQ 삭제"
          confirmLabel="삭제"
          isDanger
          isSubmitting={isDeleting}
          onClose={() => setIsDeleteOpen(false)}
          onConfirm={() => handleDelete(faq)}
        >
          <b className="block">{faq.question}</b>
          <p className="mt-1.5">
            소비자 앱 고객센터에서 바로 사라지고 되돌릴 수 없습니다.
          </p>
        </ActionDialog>
      )}
      {leaveDialog}
    </>
  );
}
