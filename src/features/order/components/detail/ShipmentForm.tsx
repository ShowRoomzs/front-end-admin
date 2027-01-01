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
  type InvoiceLine,
  SAME_LINE,
  SHIPMENT_NOTE_MAX,
  shipmentNotePlaceholder,
  type ShipmentDraft,
} from "@/features/order/constants/shipment";
import type { ShipItem } from "@/features/order/utils/shipItems";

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

/** 택배사 · 송장번호 두 칸 */
function InvoiceFields(props: {
  id: string;
  carrier: DeliveryCarrier | "";
  trackingNumber: string;
  disabled?: boolean;
  /** 아직 보내지 않은 상품은 비워 둘 수 있다 */
  isOptional?: boolean;
  isInvalid?: boolean;
  onChange: (next: {
    carrier: DeliveryCarrier | "";
    trackingNumber: string;
  }) => void;
}) {
  const { id, carrier, trackingNumber, disabled, isInvalid, onChange } = props;
  const isRequired = !disabled && !props.isOptional;
  return (
    <>
      <DialogLabel htmlFor={`${id}-carrier`} required={isRequired}>
        택배사
      </DialogLabel>
      <DialogSelect
        id={`${id}-carrier`}
        value={carrier}
        disabled={disabled}
        onChange={(event) =>
          onChange({
            carrier: event.target.value as DeliveryCarrier | "",
            trackingNumber,
          })
        }
      >
        <CarrierOptions />
      </DialogSelect>
      <DialogLabel htmlFor={`${id}-number`} required={isRequired}>
        송장번호
      </DialogLabel>
      <input
        id={`${id}-number`}
        inputMode="numeric"
        autoComplete="off"
        placeholder="숫자만"
        aria-invalid={isInvalid}
        className={MODAL_INPUT}
        disabled={disabled}
        value={trackingNumber}
        onChange={(event) =>
          onChange({ carrier, trackingNumber: event.target.value })
        }
      />
    </>
  );
}

function ItemTitle({ item }: { item: ShipItem }) {
  return (
    <p className="text-[13px] font-semibold leading-5 [&+label]:mt-1">
      {item.name}
      <span className="ml-2 font-normal text-sz-n-600">{item.quantity}개</span>
    </p>
  );
}

/** 송장 대행 등록 — 브랜드가 답이 없을 때 운영자가 대신 적는다. 상품이 여럿이면 상품마다 적는다 */
export function ShipmentForm(props: {
  /** 브랜드가 2곳 이상이면 어느 브랜드 것인지 */
  brandName?: string;
  /** 아직 보내지 않은 상품 */
  items: Array<ShipItem>;
  draft: ShipmentDraft;
  /** 서버가 돌려준 형식 · 겹침 오류 */
  error: string | null;
  onChange: (draft: ShipmentDraft) => void;
}) {
  const { brandName, items, draft, error, onChange } = props;
  const isSplit = items.length > 1;
  let above: Pick<ShipmentDraft, "carrier" | "trackingNumber"> = draft;
  return (
    <PanelSection title="송장 대행 등록" note={brandName}>
      <div className="[&>label:first-child]:mt-0">
        {isSplit && <ItemTitle item={items[0]} />}
        <InvoiceFields
          id="shipment"
          carrier={draft.carrier}
          trackingNumber={draft.trackingNumber}
          isInvalid={!!error}
          onChange={(next) => onChange({ ...draft, ...next })}
        />
        {isSplit &&
          items.slice(1).map((item) => {
            const line = draft.lines[item.itemNo] ?? SAME_LINE;
            if (!line.isSame) above = line;
            const { carrier, trackingNumber } = above;
            const setLine = (next: InvoiceLine) =>
              onChange({
                ...draft,
                lines: { ...draft.lines, [item.itemNo]: next },
              });
            return (
              <div
                key={item.itemNo}
                className="mt-4 border-t border-sz-n-200 pt-4"
              >
                <ItemTitle item={item} />
                <label className="mt-2 flex w-fit cursor-pointer items-center gap-2 text-[13px]">
                  <input
                    type="checkbox"
                    className="size-4 cursor-pointer accent-sz-accent-500"
                    checked={line.isSame}
                    onChange={(event) =>
                      setLine({ ...line, isSame: event.target.checked })
                    }
                  />
                  위와 같은 송장
                </label>
                <InvoiceFields
                  id={`shipment-${item.itemNo}`}
                  carrier={carrier}
                  trackingNumber={trackingNumber}
                  disabled={line.isSame}
                  isOptional
                  onChange={(next) => setLine({ isSame: false, ...next })}
                />
              </div>
            );
          })}
        {error && <DialogHint isInvalid>{error}</DialogHint>}
        <DialogLabel htmlFor="shipment-note" required>
          대행 사유
        </DialogLabel>
        <DialogTextarea
          id="shipment-note"
          value={draft.note}
          onChange={(note) => onChange({ ...draft, note })}
          placeholder={shipmentNotePlaceholder()}
          maxLength={SHIPMENT_NOTE_MAX}
          isShort
        />
        <DialogHint>브랜드에 알림이 갑니다.</DialogHint>
      </div>
    </PanelSection>
  );
}
