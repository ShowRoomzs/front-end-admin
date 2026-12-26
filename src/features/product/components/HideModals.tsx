import {
  ModalLabel,
  ModalShell,
} from "@/common/components/ModalShell/ModalShell";
import {
  PANEL_BTN,
  PANEL_BTN_DANGER,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { DS_FOCUS } from "@/common/constants/dsStyle";
import { MODAL_SELECT_CHEVRON_STYLE } from "@/common/constants/selectStyle";
import {
  HIDE_DETAIL_MAX_LENGTH,
  PRODUCT_HIDE_REASONS,
} from "@/features/product/constants/params";
import type { ProductHideReasonType } from "@/features/product/services/productService";
import { useState } from "react";

const TEXTAREA_CLASS = `min-h-20 w-full resize-y rounded-[6px] border border-sz-n-300 bg-white px-3 py-2 text-[13px] leading-[1.6] text-sz-n-900 placeholder:text-sz-n-500 ${DS_FOCUS}`;

interface HideModalProps {
  productName: string;
  /** 진행중인 공구에 연결된 상품이면 공구는 그대로라는 안내를 붙인다 */
  isInGroupBuy: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (reasonType: ProductHideReasonType, detail: string) => void;
}

/** 시안 M1 — 미진열 처리. 적은 사유는 브랜드에게 그대로 보인다 */
export function HideModal(props: HideModalProps) {
  const { productName, isInGroupBuy, isSubmitting, onClose, onSubmit } = props;
  const [reasonType, setReasonType] = useState<ProductHideReasonType | "">("");
  const [detail, setDetail] = useState("");
  const isDetailRequired = reasonType === "OTHER";
  const canSubmit =
    reasonType !== "" && (!isDetailRequired || detail.trim() !== "");

  return (
    <ModalShell
      isOpen
      title="미진열 처리"
      width={480}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={PANEL_BTN} onClick={onClose}>
            취소
          </button>
          <button
            type="button"
            className={PANEL_BTN_DANGER}
            disabled={!canSubmit || isSubmitting}
            onClick={() => reasonType && onSubmit(reasonType, detail.trim())}
          >
            미진열 처리
          </button>
        </>
      }
    >
      <p className="mb-4 text-[12px] leading-[1.7] text-sz-n-700">
        <b className="font-semibold text-sz-n-900">{productName}</b> 상품을
        미진열합니다. 소비자 화면에서 바로 내려갑니다.
      </p>
      <ModalLabel required>미진열 사유</ModalLabel>
      <select
        autoFocus
        aria-label="미진열 사유"
        value={reasonType}
        onChange={(event) =>
          setReasonType(event.target.value as ProductHideReasonType | "")
        }
        style={MODAL_SELECT_CHEVRON_STYLE}
        className={`h-8 w-full cursor-pointer appearance-none rounded-[6px] border border-sz-n-300 bg-white pl-2.5 pr-[30px] text-[13px] text-sz-n-900 hover:border-sz-n-400 ${DS_FOCUS}`}
      >
        <option value="">사유 선택</option>
        {PRODUCT_HIDE_REASONS.map((reason) => (
          <option key={reason.value} value={reason.value}>
            {reason.label}
          </option>
        ))}
      </select>
      <div className="mt-4">
        <ModalLabel
          required={isDetailRequired}
          optionalText={isDetailRequired ? undefined : "(선택)"}
        >
          상세 사유
        </ModalLabel>
        <textarea
          aria-label="상세 사유"
          maxLength={HIDE_DETAIL_MAX_LENGTH}
          placeholder="브랜드가 무엇을 고쳐야 하는지 적습니다. 브랜드에게 그대로 보이고 알림이 갑니다."
          value={detail}
          onChange={(event) => setDetail(event.target.value)}
          className={TEXTAREA_CLASS}
        />
      </div>
      {isInGroupBuy && (
        <p className="mt-3 break-keep rounded-[6px] bg-sz-n-100 px-3 py-2.5 text-[12px] leading-[1.6] text-sz-n-700">
          진행중인 공구에 연결된 상품입니다. 이 상품만 소비자 화면에서 내려가고
          공구와 계약은 그대로입니다. 공구를 멈추려면 공구 관리에서 중단하세요.
        </p>
      )}
    </ModalShell>
  );
}

interface KeepHiddenModalProps {
  productName: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (detail: string) => void;
}

/** 시안 M2 — 미진열 유지. 무엇이 남았는지 적어야 눌린다 */
export function KeepHiddenModal(props: KeepHiddenModalProps) {
  const { productName, isSubmitting, onClose, onSubmit } = props;
  const [detail, setDetail] = useState("");

  return (
    <ModalShell
      isOpen
      title="미진열 유지"
      width={480}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={PANEL_BTN} onClick={onClose}>
            취소
          </button>
          <button
            type="button"
            className={PANEL_BTN_PRIMARY}
            disabled={detail.trim() === "" || isSubmitting}
            onClick={() => onSubmit(detail.trim())}
          >
            미진열 유지
          </button>
        </>
      }
    >
      <p className="mb-4 text-[12px] leading-[1.7] text-sz-n-700">
        <b className="font-semibold text-sz-n-900">{productName}</b> 상품을
        미진열로 둡니다. 브랜드가 다시 고치면 재검토 대기로 돌아옵니다.
      </p>
      <ModalLabel required>아직 고쳐야 할 것</ModalLabel>
      <textarea
        autoFocus
        aria-label="아직 고쳐야 할 것"
        maxLength={HIDE_DETAIL_MAX_LENGTH}
        placeholder="브랜드에게 그대로 보이고 알림이 갑니다."
        value={detail}
        onChange={(event) => setDetail(event.target.value)}
        className={TEXTAREA_CLASS}
      />
    </ModalShell>
  );
}
