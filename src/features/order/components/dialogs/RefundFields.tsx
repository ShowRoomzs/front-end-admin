import {
  DialogHint,
  DialogLabel,
  DialogSelect,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import { MODAL_INPUT } from "@/features/order/components/shared/filterStyle";
import { REFUND_REASONS } from "@/features/order/constants/labels";
import { formatNumber, formatWon } from "@/features/order/utils/format";
import type { RefundDraft } from "@/features/order/utils/refund";

const DETAIL_MAX = 500;

/** 운영자 환불의 사유 · 금액 · 택배사 조회 결과 · 근거 — 창과 상세 오른쪽 칸이 함께 쓴다 */
export function RefundFields(props: {
  draft: RefundDraft;
  limit: number;
  onChange: (draft: RefundDraft) => void;
  carrierPlaceholder?: string;
  /** 상품 미수령이면 택배사 조회 결과만 적는다 */
  isNoteHiddenWhenMissed?: boolean;
}) {
  const { draft, limit, onChange, carrierPlaceholder } = props;
  const isNotReceived = draft.reason === "NOT_RECEIVED";
  const change = (patch: Partial<RefundDraft>) =>
    onChange({ ...draft, ...patch });
  return (
    <>
      <DialogLabel htmlFor="refund-reason" required>
        사유
      </DialogLabel>
      <DialogSelect
        id="refund-reason"
        value={draft.reason}
        onChange={(event) =>
          change({ reason: event.target.value as RefundDraft["reason"] })
        }
      >
        <option value="">선택</option>
        {REFUND_REASONS.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </DialogSelect>
      <DialogLabel htmlFor="refund-amount" required>
        환불 금액
      </DialogLabel>
      <input
        id="refund-amount"
        inputMode="numeric"
        autoComplete="off"
        className={MODAL_INPUT}
        value={draft.amount > 0 ? formatNumber(draft.amount) : ""}
        onChange={(event) =>
          change({
            amount: Math.min(
              limit,
              Number(event.target.value.replace(/\D/g, ""))
            ),
          })
        }
      />
      <DialogHint>최대 {formatWon(limit)}</DialogHint>
      {isNotReceived && (
        <>
          <DialogLabel htmlFor="refund-carrier" required>
            택배사 조회 결과
          </DialogLabel>
          <DialogTextarea
            id="refund-carrier"
            value={draft.carrierCheck}
            onChange={(carrierCheck) => change({ carrierCheck })}
            placeholder={carrierPlaceholder}
            maxLength={DETAIL_MAX}
            isShort
          />
        </>
      )}
      {!(isNotReceived && props.isNoteHiddenWhenMissed) && (
        <>
          <DialogLabel htmlFor="refund-detail" required>
            근거
          </DialogLabel>
          <DialogTextarea
            id="refund-detail"
            value={draft.note}
            onChange={(note) => change({ note })}
            maxLength={DETAIL_MAX}
          />
        </>
      )}
    </>
  );
}
