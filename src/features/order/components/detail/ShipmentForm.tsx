import {
  DialogHint,
  DialogLabel,
  DialogSelect,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import { PanelSection } from "@/common/components/Panel/PanelSide";
import { MODAL_INPUT } from "@/features/order/components/shared/filterStyle";
import { TRACKING_CARRIERS } from "@/features/order/constants/labels";
import type { DeliveryCarrier } from "@/features/order/types";
import {
  SHIPMENT_NOTE_MAX,
  type ShipmentDraft,
} from "@/features/order/constants/shipment";

export function CarrierOptions() {
  return (
    <>
      <option value="">선택</option>
      {TRACKING_CARRIERS.map((carrier) => (
        <option key={carrier.value} value={carrier.value}>
          {carrier.label}
        </option>
      ))}
    </>
  );
}

/** 송장 대행 등록 — 브랜드가 답이 없을 때 운영자가 대신 적는다 */
export function ShipmentForm(props: {
  /** 브랜드가 2곳 이상이면 어느 브랜드 것인지 */
  brandName?: string;
  draft: ShipmentDraft;
  /** 서버가 돌려준 형식 · 겹침 오류 */
  error: string | null;
  onChange: (draft: ShipmentDraft) => void;
}) {
  const { brandName, draft, error, onChange } = props;
  return (
    <PanelSection title="송장 대행 등록" note={brandName}>
      <div className="[&>label:first-child]:mt-0">
        <DialogLabel htmlFor="shipment-carrier" required>
          택배사
        </DialogLabel>
        <DialogSelect
          id="shipment-carrier"
          value={draft.carrier}
          onChange={(event) =>
            onChange({
              ...draft,
              carrier: event.target.value as DeliveryCarrier | "",
            })
          }
        >
          <CarrierOptions />
        </DialogSelect>
        <DialogLabel htmlFor="shipment-number" required>
          송장번호
        </DialogLabel>
        <input
          id="shipment-number"
          inputMode="numeric"
          autoComplete="off"
          placeholder="숫자만"
          aria-invalid={!!error}
          className={MODAL_INPUT}
          value={draft.trackingNumber}
          onChange={(event) =>
            onChange({ ...draft, trackingNumber: event.target.value })
          }
        />
        {error && <DialogHint isInvalid>{error}</DialogHint>}
        <DialogLabel htmlFor="shipment-note" required>
          대행 사유
        </DialogLabel>
        <DialogTextarea
          id="shipment-note"
          value={draft.note}
          onChange={(note) => onChange({ ...draft, note })}
          placeholder="예: 브랜드가 전화로 송장번호를 알려 줌"
          maxLength={SHIPMENT_NOTE_MAX}
          isShort
        />
        <DialogHint>브랜드에 알림이 갑니다.</DialogHint>
      </div>
    </PanelSection>
  );
}
