import {
  DialogHint,
  DialogLabel,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import { HistorySection } from "@/common/components/Panel/HistorySection";
import {
  KvList,
  KvRow,
  PanelActions,
  PanelSection,
  PanelSide,
  PanelSideBody,
} from "@/common/components/Panel/PanelSide";
import { PANEL_BTN_PRIMARY } from "@/common/components/Panel/panelStyle";
import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import { ClaimNow } from "@/features/claim/components/detail/ClaimNow";
import type { ClaimDetail } from "@/features/claim/types";
import { claimHistory, claimTaskKind } from "@/features/claim/utils/view";
import { MemoPending } from "@/features/order/components/shared/detailParts";
import { inquiryPath, settlementPath } from "@/features/order/constants/params";
import type { AdminOrderDetail } from "@/features/order/types";
import { formatMonthDay, formatWon } from "@/features/order/utils/format";
import { cn } from "@/lib/utils";

export const REASON_MAX = 500;
const CHOICE =
  "h-10 rounded-[6px] border text-[13px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-sz-accent-500";

/** 상세 오른쪽 — 지금 · 판정 · 메모 · 정산 · 이력 */
export function ClaimSide(props: {
  detail: ClaimDetail;
  order: AdminOrderDetail | undefined;
  isAccepted: boolean;
  onAccept: () => void;
  reason: string;
  onChangeReason: (reason: string) => void;
  /** 확인 창을 연다 */
  onSubmit: () => void;
}) {
  const {
    detail,
    order,
    isAccepted,
    onAccept,
    reason,
    onChangeReason,
    onSubmit,
  } = props;
  const { claim, dispute, settlement } = detail;
  const kind = claimTaskKind(detail);
  const confirm = claim.purchaseConfirm;
  const settlementId = order?.groups.find(
    (group) => group.deliveryGroupId === detail.deliveryGroupId
  )?.settlement?.settlementId;
  const refundAmount =
    kind === "DISPUTE"
      ? detail.disputeRefundAmount
      : detail.unansweredRefundAmount;

  return (
    <PanelSide>
      <PanelSideBody>
        <ClaimNow detail={detail} order={order} />

        {kind === "DISPUTE" && dispute && (
          <PanelSection title="판정">
            <div className="mb-1 grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={isAccepted}
                onClick={onAccept}
                className={cn(
                  CHOICE,
                  "cursor-pointer",
                  isAccepted
                    ? "border-sz-accent-600 bg-sz-accent-50 text-sz-accent-600"
                    : "border-sz-n-300 bg-white hover:border-sz-n-400 hover:bg-sz-n-50"
                )}
              >
                이의 받아들이기
              </button>
              {/* 유지 판정 API가 없다(AH-25) — 지금은 1:1 문의에 답변하면 반려가 유지된다 */}
              <button
                type="button"
                disabled
                className={cn(
                  CHOICE,
                  "cursor-not-allowed border-sz-n-200 bg-sz-n-100 text-sz-n-500"
                )}
              >
                반려 유지 · 준비 중
              </button>
            </div>
            <p className="break-keep text-[12px] leading-5 text-sz-n-600">
              반려를 유지하려면{" "}
              <PanelLink to={inquiryPath(dispute.inquiryId)}>
                1:1 문의에서 답변
              </PanelLink>
            </p>
            <DialogLabel
              htmlFor="claim-reason"
              required
              counter={`${reason.length} / ${REASON_MAX}`}
            >
              판정 사유
            </DialogLabel>
            <DialogTextarea
              id="claim-reason"
              value={reason}
              onChange={onChangeReason}
              maxLength={REASON_MAX}
            />
            <DialogHint>
              소비자 문의의 답변이 되고 브랜드에도 보입니다
            </DialogHint>
          </PanelSection>
        )}

        {kind === "UNANSWERED" && (
          <PanelSection title="운영자 환불">
            <div className="[&>label:first-child]:mt-0">
              <DialogLabel
                htmlFor="claim-reason"
                required
                counter={`${reason.length} / ${REASON_MAX}`}
              >
                확인 내용
              </DialogLabel>
              <DialogTextarea
                id="claim-reason"
                value={reason}
                onChange={onChangeReason}
                placeholder="예: 브랜드 담당자에게 두 번 전화했으나 받지 않음"
                maxLength={REASON_MAX}
              />
              <DialogHint>브랜드가 이미 검수했으면 하지 않습니다.</DialogHint>
            </div>
          </PanelSection>
        )}

        <MemoPending />

        <PanelSection title="정산">
          <KvList labelWidth={116}>
            {confirm && (
              <KvRow label="구매확정">
                {confirm.paused
                  ? `멈춤 · 남은 ${confirm.remainingDays ?? 0}일`
                  : confirm.dueAt
                    ? `${formatMonthDay(confirm.dueAt)} 예정`
                    : "아직 정해지지 않음"}
              </KvRow>
            )}
            <KvRow label="정산">
              {settlement ? (
                <>
                  {settlementId !== undefined ? (
                    <PanelLink to={settlementPath(settlementId)}>
                      {settlement.settlementNumber}
                    </PanelLink>
                  ) : (
                    settlement.settlementNumber
                  )}{" "}
                  · {settlement.statusLabel}
                  {settlement.confirmedAt &&
                    ` · 확정 ${formatMonthDay(settlement.confirmedAt)}`}
                </>
              ) : (
                "아직 들어가지 않음"
              )}
            </KvRow>
            {settlement?.deductOnPass && (
              <KvRow label="통과하면">브랜드의 다음 정산에서 차감</KvRow>
            )}
          </KvList>
        </PanelSection>
        <HistorySection items={claimHistory(detail)} />
      </PanelSideBody>

      {kind && (
        <PanelActions
          note={
            refundAmount !== null && (kind === "UNANSWERED" || isAccepted)
              ? `${formatWon(refundAmount)}을 환불 대기에 넣음`
              : undefined
          }
        >
          <button
            type="button"
            className={PANEL_BTN_PRIMARY}
            disabled={
              reason.trim() === "" || (kind === "DISPUTE" && !isAccepted)
            }
            onClick={onSubmit}
          >
            {kind === "DISPUTE" ? "판정하기" : "환불 대기에 넣기"}
          </button>
        </PanelActions>
      )}
    </PanelSide>
  );
}
