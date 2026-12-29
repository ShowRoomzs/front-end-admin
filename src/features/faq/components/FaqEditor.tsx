import { DialogLabel } from "@/common/components/Dialog/ActionDialog";
import {
  EDITOR_INPUT_CLASS,
  EditorBody,
  EditorTitle,
} from "@/common/components/Panel/EditorParts";
import { PanelActions } from "@/common/components/Panel/PanelSide";
import {
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { MODAL_SELECT_CHEVRON_STYLE } from "@/common/constants/selectStyle";
import { formatDateOnly } from "@/common/utils/formatDate";
import {
  ANSWER_MAX_LENGTH,
  QUESTION_MAX_LENGTH,
} from "@/features/faq/constants/params";
import type { Faq, FaqCategory, FaqRequest } from "@/features/faq/types/faq";

/** 시안 08 오른쪽 — 고치기 · 등록. 쓰던 값은 화면이 들고 있는다(다른 줄로 갈 때 물어보려고) */
export default function FaqEditor(props: {
  /** 없으면 등록 */
  faq: Faq | null;
  categories: Array<FaqCategory>;
  value: FaqRequest;
  isDirty: boolean;
  isSaving: boolean;
  onChange: (value: FaqRequest) => void;
  onCancel: () => void;
  onSave: () => void;
  onDelete: () => void;
}) {
  const { faq, categories, value, isDirty, isSaving } = props;
  const { onChange, onCancel, onSave, onDelete } = props;
  const isValid =
    value.category !== "" &&
    value.question.trim() !== "" &&
    value.answer.trim() !== "" &&
    value.question.length <= QUESTION_MAX_LENGTH &&
    value.answer.length <= ANSWER_MAX_LENGTH;

  return (
    <>
      <EditorBody>
        <EditorTitle
          title={faq ? "FAQ 수정" : "FAQ 등록"}
          meta={faq && `${formatDateOnly(faq.modifiedAt)} 수정`}
        />
        <DialogLabel htmlFor="faq-category" required>
          분류
        </DialogLabel>
        <select
          id="faq-category"
          value={value.category}
          style={MODAL_SELECT_CHEVRON_STYLE}
          className={`${EDITOR_INPUT_CLASS} w-[220px] cursor-pointer appearance-none pl-2.5 pr-8`}
          onChange={(event) =>
            onChange({ ...value, category: event.target.value })
          }
        >
          {!faq && (
            <option value="" disabled>
              분류 선택
            </option>
          )}
          {categories.map((category) => (
            <option key={category.key} value={category.key}>
              {category.description}
            </option>
          ))}
        </select>
        <DialogLabel
          htmlFor="faq-question"
          required
          counter={`${value.question.length.toLocaleString()} / ${QUESTION_MAX_LENGTH.toLocaleString()}`}
        >
          질문
        </DialogLabel>
        <input
          id="faq-question"
          value={value.question}
          maxLength={QUESTION_MAX_LENGTH}
          className={`${EDITOR_INPUT_CLASS} w-full px-3`}
          onChange={(event) =>
            onChange({ ...value, question: event.target.value })
          }
        />
        <DialogLabel
          htmlFor="faq-answer"
          required
          counter={`${value.answer.length.toLocaleString()} / ${ANSWER_MAX_LENGTH.toLocaleString()}`}
        >
          답변
        </DialogLabel>
        <textarea
          id="faq-answer"
          value={value.answer}
          maxLength={ANSWER_MAX_LENGTH}
          className="mb-5 block h-[420px] w-full shrink-0 resize-none rounded-[6px] border border-sz-n-300 bg-white px-3 py-2.5 text-[14px] leading-[23px] text-sz-n-900 outline-none focus:border-sz-accent-500"
          onChange={(event) =>
            onChange({ ...value, answer: event.target.value })
          }
        />
      </EditorBody>
      <PanelActions
        left={
          faq && (
            <button type="button" className={PANEL_BTN} onClick={onDelete}>
              삭제
            </button>
          )
        }
      >
        {(isDirty || !faq) && (
          <button type="button" className={PANEL_BTN} onClick={onCancel}>
            취소
          </button>
        )}
        <button
          type="button"
          className={PANEL_BTN_PRIMARY}
          disabled={!isDirty || !isValid || isSaving}
          onClick={onSave}
        >
          {faq ? "저장" : "등록"}
        </button>
      </PanelActions>
    </>
  );
}
