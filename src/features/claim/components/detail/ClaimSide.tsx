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
import { ADMIN_CLAIM_QUERY_KEYS } from "@/features/claim/constants/queryKeys";
import type { ClaimDetail } from "@/features/claim/types";
import type { Verdict } from "@/features/claim/components/detail/ClaimMain";
import { claimHistory, claimTaskKind } from "@/features/claim/utils/view";
import { settlementPath } from "@/features/order/constants/params";
import type { AdminOrderDetail } from "@/features/order/types";
import { formatMonthDay, formatWon } from "@/features/order/utils/format";
import { RecordMemoSection } from "@/features/recordMemo/components/RecordMemoSection";
import { cn } from "@/lib/utils";

export const REASON_MAX = 500;
const CHOICE =
  "h-10 rounded-[6px] border text-[13px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-sz-accent-500 disabled:cursor-not-allowed disabled:border-sz-n-200 disabled:bg-sz-n-100 disabled:text-sz-n-500";
const CHOICE_ON =
  "cursor-pointer border-sz-accent-600 bg-sz-accent-50 text-sz-accent-600";
const CHOICE_OFF =
  "cursor-pointer border-sz-n-300 bg-white enabled:hover:border-sz-n-400 enabled:hover:bg-sz-n-50";

/** 상세 오른쪽 — 지금 · 판정 · 메모 · 정산 · 이력 */
export function ClaimSide(props: {
  detail: ClaimDetail;
  order: AdminOrderDetail | undefined;
  verdict: Verdict | null;
  onChangeVerdict: (verdict: Verdict) => void;
  reason: string;
  onChangeReason: (reason: string) => void;
  /** 확인 창을 연다 */
  onSubmit: () => void;
}) {
  const {
    detail,
    order,
    verdict,
    onChangeVerdict,
    reason,
    onChangeReason,
    onSubmit,
  } = props;
  const { claim, dispute, settlement } = detail;
  const kind = claimTaskKind(detail);
  const isAccepted = verdict === "ACCEPT";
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
                onClick={() => onChangeVerdict("ACCEPT")}
                className={cn(CHOICE, isAccepted ? CHOICE_ON : CHOICE_OFF)}
              >
                이의 받아들이기
              </button>
              <button
                type="button"
                aria-pressed={verdict === "KEEP"}
                onClick={() => onChangeVerdict("KEEP")}
                className={cn(
                  CHOICE,
                  verdict === "KEEP" ? CHOICE_ON : CHOICE_OFF
                )}
              >
                반려 유지
              </button>
            </div>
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

        <RecordMemoSection
          type="CLAIM"
          targetIds={[claim.summary.claimId]}
          listKeys={[ADMIN_CLAIM_QUERY_KEYS.LIST]}
        />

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
              : verdict === "KEEP"
                ? "문의에 답변하고 종료함"
                : undefined
          }
        >
          <button
            type="button"
            className={PANEL_BTN_PRIMARY}
            disabled={
              reason.trim() === "" || (kind === "DISPUTE" && verdict === null)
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
