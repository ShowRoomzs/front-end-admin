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
import { ChoiceButtons } from "@/features/claim/components/detail/ChoiceButtons";
import { ClaimInspectSection } from "@/features/claim/components/detail/ClaimInspectSection";
import { ClaimNow } from "@/features/claim/components/detail/ClaimNow";
import { ADMIN_CLAIM_QUERY_KEYS } from "@/features/claim/constants/queryKeys";
import type { ClaimDetail, InspectDraft } from "@/features/claim/types";
import type { Verdict } from "@/features/claim/components/detail/ClaimMain";
import {
  claimHistory,
  confirmedText,
  isFreightDispute,
  splitPartner,
  type ClaimTaskKind,
} from "@/features/claim/utils/view";
import { Note } from "@/features/order/components/shared/detailParts";
import { settlementPath } from "@/features/order/constants/params";
import type { AdminOrderDetail } from "@/features/order/types";
import { formatMonthDay, formatWon } from "@/features/order/utils/format";
import { RecordMemoSection } from "@/features/recordMemo/components/RecordMemoSection";

export const REASON_MAX = 500;

/** 상세 오른쪽 — 지금 · 판정 · 메모 · 정산 · 이력 */
export function ClaimSide(props: {
  detail: ClaimDetail;
  order: AdminOrderDetail | undefined;
  verdict: Verdict | null;
  onChangeVerdict: (verdict: Verdict) => void;
  reason: string;
  onChangeReason: (reason: string) => void;
  /** 탈퇴한 브랜드 대신 하는 검수 */
  inspect: InspectDraft;
  onChangeInspect: (draft: InspectDraft) => void;
  kind: ClaimTaskKind | null;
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
    inspect,
    onChangeInspect,
    kind,
    onSubmit,
  } = props;
  const { claim, dispute, settlement } = detail;
  const row = claim.summary;
  const isFreight = isFreightDispute(detail);
  const isAccepted = verdict === "ACCEPT";
  const confirm = claim.purchaseConfirm;
  const confirmed = confirmedText(detail, order);
  const settlementId = order?.groups.find(
    (group) => group.deliveryGroupId === detail.deliveryGroupId
  )?.settlement?.settlementId;
  const refundAmount =
    kind === "DISPUTE"
      ? detail.disputeRefundAmount
      : detail.unansweredRefundAmount;

  const isReady =
    kind === "INSPECTION"
      ? inspect.result === "PASS" ||
        (inspect.result === "REJECT" &&
          inspect.reasonCode !== "" &&
          inspect.photos.length > 0 &&
          inspect.message.trim() !== "")
      : reason.trim() !== "" && (kind !== "DISPUTE" || verdict !== null);
  const isReturnRefund =
    row.type === "RETURN" &&
    (row.outcome === null
      ? !claim.rejection
      : row.outcome.code === "REFUNDED" ||
        row.outcome.code === "REFUND_PENDING");

  /** 누르면 무슨 일이 생기는지 — 아래 버튼 줄 왼쪽 */
  const note = () => {
    if (kind === "INSPECTION") {
      if (inspect.result === "PASS") {
        return row.type === "RETURN"
          ? `${formatWon(claim.refund?.requestExpectedAmount ?? 0)} 바로 환불`
          : "새 상품 재발송 대기로 넘어감";
      }
      if (inspect.result !== "REJECT") return undefined;
      if (claim.reshipFeeCharged) return "낸 교환 배송비로 다시 보냄";
      const preview = claim.freightPreview;
      return preview
        ? `소비자가 ${formatWon(preview.reshipFee + preview.collectFreight)}을 결제하면 다시 보냄`
        : "소비자가 재발송비를 결제하면 다시 보냄";
    }
    if (kind === "UNANSWERED") return `${formatWon(refundAmount ?? 0)} 환불`;
    if (isAccepted) {
      if (!refundAmount) return "배송비 결제 요청을 취소함";
      return `${formatWon(refundAmount)}을 환불 대기에 넣음`;
    }
    return verdict === "KEEP" ? "문의에 답변하고 종료함" : undefined;
  };

  return (
    <PanelSide>
      <PanelSideBody>
        <ClaimNow detail={detail} order={order} kind={kind} />

        {kind === "DISPUTE" && dispute && (
          <PanelSection title="판정">
            <ChoiceButtons
              value={verdict}
              options={[
                { value: "ACCEPT", label: "이의 받아들이기" },
                {
                  value: "KEEP",
                  label: isFreight ? "바뀐 사유 유지" : "반려 유지",
                },
              ]}
              onChange={onChangeVerdict}
            />
            {verdict && (
              <>
                <DialogLabel htmlFor="claim-reason" required>
                  판정 사유
                </DialogLabel>
                <DialogTextarea
                  id="claim-reason"
                  value={reason}
                  onChange={onChangeReason}
                  placeholder="무엇을 보고 어떻게 판단했는지 적습니다"
                  maxLength={REASON_MAX}
                />
                <p className="mt-1.5 flex justify-between text-[11px] tabular-nums text-sz-n-600">
                  <span>소비자 문의의 답변이 되고 브랜드에도 보입니다</span>
                  {reason.length} / {REASON_MAX}
                </p>
              </>
            )}
          </PanelSection>
        )}

        {kind === "INSPECTION" && (
          <ClaimInspectSection
            draft={inspect}
            onChange={onChangeInspect}
            isBlocked={!claim.actions.canPass}
          />
        )}

        {kind === "UNANSWERED" && (
          <PanelSection title="운영자 환불">
            <div className="[&>label:first-child]:mt-0">
              <DialogLabel htmlFor="claim-reason" required>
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
            {confirmed && <KvRow label="구매확정">{confirmed}</KvRow>}
            {confirm && !confirmed && (
              <KvRow label="구매확정">
                {confirm.paused && row.reshipReason === "EXCHANGE" ? (
                  <>
                    멈춤<Note>새 상품이 도착하면 7일을 다시 셈</Note>
                  </>
                ) : confirm.paused ? (
                  `멈춤 · 남은 ${confirm.remainingDays ?? 0}일`
                ) : confirm.dueAt ? (
                  `${formatMonthDay(confirm.dueAt)} 예정`
                ) : (
                  "아직 정해지지 않음"
                )}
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
                  ·{" "}
                  {settlement.confirmedAt
                    ? `확정 ${formatMonthDay(settlement.confirmedAt)}`
                    : settlement.statusLabel}
                </>
              ) : (
                <>
                  {isReturnRefund && splitPartner(detail)
                    ? `통과한 ${row.quantity}개는 들어가지 않음`
                    : isReturnRefund
                      ? "환불하면 들어가지 않음"
                      : "아직 들어가지 않음"}
                </>
              )}
            </KvRow>
            {settlement?.deductOnPass && (
              <KvRow label="환불하면">
                {/* 탈퇴한 브랜드는 다음 정산이 없어 차감할 수 없다 — 서버도 「회수할 수 없음」으로 남긴다 */}
                {kind === "INSPECTION" ? (
                  <>
                    {detail.brandName}에 청구<Note>다음 정산이 없음</Note>
                  </>
                ) : (
                  "브랜드의 다음 정산에서 차감"
                )}
              </KvRow>
            )}
          </KvList>
        </PanelSection>
        <HistorySection items={claimHistory(detail, order)} />
      </PanelSideBody>

      {kind && (
        <PanelActions note={note()}>
          <button
            type="button"
            className={PANEL_BTN_PRIMARY}
            disabled={!isReady}
            onClick={onSubmit}
          >
            {kind === "INSPECTION"
              ? "검수 완료"
              : kind === "DISPUTE"
                ? "판정하기"
                : "환불 대기에 넣기"}
          </button>
        </PanelActions>
      )}
    </PanelSide>
  );
}
