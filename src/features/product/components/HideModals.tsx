import {
  ActionDialog,
  DialogBox,
  DialogLabel,
  DialogSelect,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import {
  HIDE_DETAIL_MAX_LENGTH,
  PRODUCT_HIDE_REASONS,
} from "@/features/product/constants/params";
import type { ProductHideReasonType } from "@/features/product/services/productService";
import { useState } from "react";

interface HideModalProps {
  productName: string;
  /** 판매 중인 공구에 연결된 상품이면 공구는 그대로라는 안내를 붙인다 */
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
    <ActionDialog
      title="미진열 처리"
      width={480}
      confirmLabel="미진열 처리"
      isDanger
      canConfirm={canSubmit}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() => reasonType && onSubmit(reasonType, detail.trim())}
    >
      <p className="break-keep">
        <b>{productName}</b> 상품을 미진열합니다. 소비자 화면에서 바로
        내려갑니다.
      </p>
      <DialogLabel htmlFor="hide-reason" required>
        미진열 사유
      </DialogLabel>
      <DialogSelect
        id="hide-reason"
        autoFocus
        value={reasonType}
        onChange={(event) =>
          setReasonType(event.target.value as ProductHideReasonType | "")
        }
      >
        <option value="">사유 선택</option>
        {PRODUCT_HIDE_REASONS.map((reason) => (
          <option key={reason.value} value={reason.value}>
            {reason.label}
          </option>
        ))}
      </DialogSelect>
      <DialogLabel
        htmlFor="hide-detail"
        required={isDetailRequired}
        note={isDetailRequired ? undefined : "(선택)"}
      >
        상세 사유
      </DialogLabel>
      <DialogTextarea
        id="hide-detail"
        maxLength={HIDE_DETAIL_MAX_LENGTH}
        placeholder="브랜드가 무엇을 고쳐야 하는지 적습니다. 브랜드에게 그대로 보이고 알림이 갑니다."
        value={detail}
        onChange={setDetail}
      />
      {isInGroupBuy && (
        <DialogBox>
          판매 중인 공구에 연결된 상품입니다. 이 상품만 소비자 화면에서 내려가고
          공구와 계약은 그대로입니다. 공구를 멈추려면 공구 관리에서 중단하세요.
        </DialogBox>
      )}
    </ActionDialog>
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
    <ActionDialog
      title="미진열 유지"
      width={480}
      confirmLabel="미진열 유지"
      canConfirm={detail.trim() !== ""}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() => onSubmit(detail.trim())}
    >
      <p className="break-keep">
        <b>{productName}</b> 상품을 미진열로 둡니다. 브랜드가 다시 고치면 재검토
        대기로 돌아옵니다.
      </p>
      <DialogLabel htmlFor="keep-hidden-detail" required>
        아직 고쳐야 할 것
      </DialogLabel>
      <DialogTextarea
        id="keep-hidden-detail"
        maxLength={HIDE_DETAIL_MAX_LENGTH}
        placeholder="브랜드에게 그대로 보이고 알림이 갑니다."
        value={detail}
        onChange={setDetail}
      />
    </ActionDialog>
  );
}
