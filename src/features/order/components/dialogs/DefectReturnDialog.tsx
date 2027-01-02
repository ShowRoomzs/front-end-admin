import {
  ActionDialog,
  DialogHint,
  DialogLabel,
  DialogSelect,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import toast from "@/common/lib/toast";
import { Checkbox } from "@/components/ui/checkbox";
import { DialogLead } from "@/features/order/components/shared/detailParts";
import { MODAL_INPUT } from "@/features/order/components/shared/filterStyle";
import { DEFECT_REASONS } from "@/features/order/constants/labels";
import { useOpenDefectClaim } from "@/features/order/hooks/useOrderMutations";
import type {
  AdminOrderDetail,
  AdminOrderGroupDetail,
  ClaimReason,
} from "@/features/order/types";
import {
  itemName,
  parseDotDate,
  toEventTime,
} from "@/features/order/utils/format";
import dayjs from "dayjs";
import { useState } from "react";

const DETAIL_MAX = 1000;

/** 하자 반품 접수 창 — 구매확정 뒤에는 앱에서 반품을 신청할 수 없어 운영자가 대신 연다 */
export function DefectReturnDialog(props: {
  detail: AdminOrderDetail;
  group: AdminOrderGroupDetail;
  /** 이 주문의 문의에 첨부된 사진 */
  inquiryPhotos: Array<string>;
  onClose: () => void;
}) {
  const { detail, group, inquiryPhotos, onClose } = props;
  const items = group.items
    .map((item) => ({
      ...item,
      remaining: item.quantity - item.returnedQuantity,
    }))
    .filter(
      (item) =>
        ["PAID", "PURCHASE_CONFIRMED"].includes(item.status) &&
        item.remaining > 0
    );
  // 하나뿐이면 골라 둔다
  const [quantities, setQuantities] = useState<Record<number, number>>(
    items.length === 1 ? { [items[0].orderProductId]: items[0].remaining } : {}
  );
  const [reasonCode, setReasonCode] = useState<ClaimReason | "">("");
  const [text, setText] = useState("");
  const [hasEvidence, setHasEvidence] = useState(false);
  const [dateText, setDateText] = useState("");
  const { mutateAsync, isPending } = useOpenDefectClaim();

  const chosen = items.filter((item) => quantities[item.orderProductId] > 0);
  const { deliveredAt } = group.shipping;
  const suppliedOn = deliveredAt
    ? toEventTime(deliveredAt).startOf("day")
    : null;
  const noticedOn = parseDotDate(dateText);
  const isInvalid = dateText.length >= 10 && !noticedOn;
  const isOutOfRange =
    !!noticedOn &&
    (noticedOn.isAfter(dayjs(), "day") ||
      (!!suppliedOn && noticedOn.isBefore(suppliedOn, "day")));

  const toggle = (id: number, remaining: number) =>
    setQuantities((prev) => ({ ...prev, [id]: prev[id] > 0 ? 0 : remaining }));

  const handleConfirm = async () => {
    if (!noticedOn || !reasonCode) return;
    try {
      await mutateAsync({
        orderId: detail.orderId,
        deliveryGroupId: group.deliveryGroupId,
        body: {
          items: chosen.map(({ orderProductId }) => ({
            orderProductId,
            quantity: quantities[orderProductId],
          })),
          reasonCode,
          detail: text.trim(),
          evidenceImageUrls: inquiryPhotos,
          defectNoticedOn: noticedOn.format("YYYY-MM-DD"),
        },
      });
      toast.success("하자 반품을 접수했습니다.", {
        description: "반품·교환에서 이어서 봅니다.",
      });
      onClose();
    } catch {
      // 공용 알림이 이유를 띄운다
    }
  };

  return (
    <ActionDialog
      title="하자 반품 접수"
      confirmLabel="반품 접수"
      canConfirm={
        chosen.length > 0 &&
        reasonCode !== "" &&
        text.trim() !== "" &&
        hasEvidence &&
        !!noticedOn &&
        !isOutOfRange
      }
      isSubmitting={isPending}
      onClose={() => !isPending && onClose()}
      onConfirm={handleConfirm}
    >
      <DialogLead>
        <b>{detail.orderNumber}</b>의 반품을 소비자 대신 신청합니다. 상품은
        소비자가 착불로 보냅니다.
      </DialogLead>
      {items.length > 1 || items[0]?.remaining > 1 ? (
        <fieldset className="mt-4">
          <legend className="mb-1 text-[12px] font-medium leading-5 text-sz-n-600">
            반품할 상품<span className="ml-0.5 text-sz-danger-text">*</span>
          </legend>
          {items.map((item) => (
            <div
              key={item.orderProductId}
              className="flex h-9 items-center gap-2 text-[13px]"
            >
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                <Checkbox
                  checked={quantities[item.orderProductId] > 0}
                  onCheckedChange={() =>
                    toggle(item.orderProductId, item.remaining)
                  }
                />
                <span className="truncate">{itemName(item)}</span>
              </label>
              <DialogSelect
                aria-label={`${itemName(item)} 수량`}
                className="w-[84px]"
                disabled={!quantities[item.orderProductId]}
                value={quantities[item.orderProductId] || item.remaining}
                onChange={(event) =>
                  setQuantities((prev) => ({
                    ...prev,
                    [item.orderProductId]: Number(event.target.value),
                  }))
                }
              >
                {Array.from({ length: item.remaining }, (_, index) => (
                  <option key={index} value={index + 1}>
                    {index + 1}개
                  </option>
                ))}
              </DialogSelect>
            </div>
          ))}
        </fieldset>
      ) : null}
      <DialogLabel htmlFor="defect-reason" required>
        하자 유형
      </DialogLabel>
      <DialogSelect
        id="defect-reason"
        value={reasonCode}
        onChange={(event) =>
          setReasonCode(event.target.value as ClaimReason | "")
        }
      >
        <option value="">선택</option>
        {DEFECT_REASONS.map((reason) => (
          <option key={reason.value} value={reason.value}>
            {reason.label}
          </option>
        ))}
      </DialogSelect>
      <DialogLabel htmlFor="defect-detail" required>
        하자 내용
      </DialogLabel>
      <DialogTextarea
        id="defect-detail"
        value={text}
        onChange={setText}
        placeholder="문의 번호와 확인한 내용을 적어 주세요"
        maxLength={DETAIL_MAX}
      />
      <DialogLabel htmlFor="defect-photos" required>
        증빙 사진
      </DialogLabel>
      <DialogSelect
        id="defect-photos"
        value={hasEvidence ? "INQUIRY" : ""}
        onChange={(event) => setHasEvidence(event.target.value === "INQUIRY")}
      >
        <option value="">선택</option>
        <option value="INQUIRY" disabled={inquiryPhotos.length === 0}>
          이 주문의 문의 첨부 사진
        </option>
      </DialogSelect>
      <DialogLabel htmlFor="defect-date" required>
        하자를 안 날
      </DialogLabel>
      <input
        id="defect-date"
        autoComplete="off"
        placeholder={dayjs().format("YYYY.MM.DD")}
        aria-invalid={isInvalid || isOutOfRange}
        className={MODAL_INPUT}
        value={dateText}
        onChange={(event) => setDateText(event.target.value)}
      />
      {isInvalid && (
        <DialogHint isInvalid>날짜를 2026.09.18처럼 적어 주세요</DialogHint>
      )}
      {isOutOfRange && (
        <DialogHint isInvalid>
          받은 날부터 오늘까지의 날짜만 넣을 수 있습니다
        </DialogHint>
      )}
      <DialogHint>
        받은 날부터 3개월, 하자를 안 날부터 30일 중 빠른 날까지 접수할 수
        있습니다.
      </DialogHint>
    </ActionDialog>
  );
}
