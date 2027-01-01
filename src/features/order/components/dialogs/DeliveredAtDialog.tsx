import {
  ActionDialog,
  DialogHint,
  DialogLabel,
  DialogSelect,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import toast from "@/common/lib/toast";
import { formatEventTime } from "@/common/utils/dueText";
import { DialogLead } from "@/features/order/components/shared/detailParts";
import { MODAL_INPUT } from "@/features/order/components/shared/filterStyle";
import { useCorrectDeliveredAt } from "@/features/order/hooks/useOrderMutations";
import type {
  AdminOrderDetail,
  AdminOrderGroupDetail,
} from "@/features/order/types";
import {
  parseDotDate,
  toDotDate,
  toEventTime,
  toLocalDateTime,
  formatInvoice,
} from "@/features/order/utils/format";
import dayjs from "dayjs";
import { useState } from "react";

const REASON_MAX = 300;
/** 문의 없이 전화 · 운영팀 채널로 받은 이의 */
const CHANNEL_SOURCE = "운영팀 채널";

/**
 * 배송완료일 수정 창 — 소비자의 이의를 받아들일 때만 쓴다. 날짜만 바꾸고 시각은 원래 값을 쓴다.
 * 근거로 고른 문의는 받는 칸이 따로 없어 확인한 내용 앞에 붙여 이력에 남긴다.
 */
export function DeliveredAtDialog(props: {
  detail: AdminOrderDetail;
  group: AdminOrderGroupDetail;
  onClose: () => void;
}) {
  const { detail, group, onClose } = props;
  // 송장이 여러 장이면 어느 송장의 날짜인지 고른다
  const shipments = group.shipments.filter((row) => row.deliveredAt);
  const needsShipment = group.shipments.length > 1;
  const [shipmentId, setShipmentId] = useState("");
  const shipment = shipments.find(
    (row) => String(row.shipmentId) === shipmentId
  );
  const sources = [
    ...detail.inquiries.map(
      ({ createdAt, typeLabel }) =>
        `${formatEventTime(createdAt)} 1:1 문의 · ${typeLabel}`
    ),
    CHANNEL_SOURCE,
  ];
  const [source, setSource] = useState("");
  const [note, setNote] = useState("");
  const [dateText, setDateText] = useState("");
  const { mutateAsync, isPending } = useCorrectDeliveredAt();

  const deliveredAt = shipment?.deliveredAt ?? group.shipping.deliveredAt;
  if (!deliveredAt) return null;
  const current = toEventTime(deliveredAt);
  const parsed = parseDotDate(dateText);
  const isInvalid = dateText.length >= 10 && !parsed;
  const withTime = parsed
    ?.hour(current.hour())
    .minute(current.minute())
    .second(current.second());
  // 오늘로 고치면서 시각이 아직 오지 않았으면 지금으로 맞춘다
  const target = withTime?.isAfter(dayjs()) ? dayjs() : withTime;
  const isFuture = parsed?.isAfter(dayjs(), "day") ?? false;
  const canConfirm =
    source !== "" &&
    (!needsShipment || !!shipment) &&
    note.trim() !== "" &&
    !!target &&
    !isFuture &&
    !parsed?.isSame(current, "day");

  const handleConfirm = async () => {
    if (!target) return;
    try {
      await mutateAsync({
        orderId: detail.orderId,
        deliveryGroupId: group.deliveryGroupId,
        body: {
          deliveredAt: toLocalDateTime(target),
          reason: `${source} · ${note.trim()}`,
          shipmentId: needsShipment ? shipment?.shipmentId : undefined,
        },
      });
      toast.success("배송완료일을 수정했습니다.");
      onClose();
    } catch {
      // 공용 알림이 이유를 띄운다
    }
  };

  return (
    <ActionDialog
      title="배송완료일 수정"
      confirmLabel="수정"
      canConfirm={canConfirm}
      isSubmitting={isPending}
      onClose={() => !isPending && onClose()}
      onConfirm={handleConfirm}
    >
      <DialogLead>
        <b>{detail.orderNumber}</b>의 배송완료일을 바꿉니다. 지금 값은{" "}
        {toDotDate(deliveredAt)}
        {group.shipping.deliveredSourceLabel &&
          `(${group.shipping.deliveredSourceLabel})`}
        입니다.
      </DialogLead>
      {needsShipment && (
        <>
          <DialogLabel htmlFor="delivered-shipment" required>
            송장
          </DialogLabel>
          <DialogSelect
            id="delivered-shipment"
            value={shipmentId}
            onChange={(event) => setShipmentId(event.target.value)}
          >
            <option value="">선택</option>
            {shipments.map((row) => (
              <option key={row.shipmentId} value={row.shipmentId}>
                {row.carrierLabel} {formatInvoice(row.trackingNumber)}
              </option>
            ))}
          </DialogSelect>
        </>
      )}
      <DialogLabel htmlFor="delivered-source" required>
        근거
      </DialogLabel>
      <DialogSelect
        id="delivered-source"
        value={source}
        onChange={(event) => setSource(event.target.value)}
      >
        <option value="">선택</option>
        {sources.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </DialogSelect>
      <DialogLabel htmlFor="delivered-note" required>
        확인한 내용
      </DialogLabel>
      <DialogTextarea
        id="delivered-note"
        value={note}
        onChange={setNote}
        placeholder="예: 경비실 보관 문자로 받은 날 확인"
        maxLength={REASON_MAX - source.length - 3}
        isShort
      />
      <DialogLabel htmlFor="delivered-date" required>
        수정할 배송완료일
      </DialogLabel>
      <input
        id="delivered-date"
        autoComplete="off"
        placeholder={toDotDate(deliveredAt)}
        aria-invalid={isInvalid || isFuture}
        className={MODAL_INPUT}
        value={dateText}
        onChange={(event) => setDateText(event.target.value)}
      />
      {isInvalid && (
        <DialogHint isInvalid>날짜를 2026.09.18처럼 적어 주세요</DialogHint>
      )}
      {isFuture && (
        <DialogHint isInvalid>오늘까지의 날짜만 넣을 수 있습니다</DialogHint>
      )}
      <DialogHint>
        구매확정 예정일과 반품·교환 기간이 같은 만큼 함께 움직입니다. 브랜드와
        소비자에게 알림이 가고, 원래 값은 처리 이력에 남습니다.
      </DialogHint>
    </ActionDialog>
  );
}
