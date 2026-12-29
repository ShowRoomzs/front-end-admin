import { CopyButton } from "@/common/components/Panel/CopyButton";
import {
  KvList,
  KvRow,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import { NowTitle } from "@/common/components/Panel/StatusBlocks";
import { formatEventTime } from "@/common/utils/dueText";
import { Note } from "@/features/order/components/shared/detailParts";
import type { RefundDetail } from "@/features/refund/types";
import {
  isAccountWaiting,
  manualRecord,
  refundStateLabel,
} from "@/features/refund/utils/view";

/** 지금 — 실패했으면 PG가 보낸 말을 그대로 */
export function RefundNow(props: { detail: RefundDetail }) {
  const { detail } = props;
  const { status, target, failure, autoRetry, execution, transfer, attempt } =
    detail;
  const record = transfer?.transferred ?? null;
  const manual = manualRecord(detail);
  const voided = detail.history.find((item) => item.type === "REFUND_VOIDED");

  return (
    <PanelSection title="지금">
      <NowTitle>
        {isAccountWaiting(detail)
          ? "소비자 계좌 등록 대기"
          : refundStateLabel(detail)}
      </NowTitle>
      <KvList labelWidth={116}>
        {failure && (
          <>
            <KvRow label="PG 응답">
              {failure.message}
              {failure.code && <Note>{failure.code}</Note>}
            </KvRow>
            <KvRow label="보낸 횟수">
              {[
                `${attempt}번`,
                failure.at && `마지막 ${formatEventTime(failure.at)}`,
              ]
                .filter(Boolean)
                .join(" · ")}
              {autoRetry && !autoRetry.exhausted && (
                <Note>자동으로 다시 보낼 예정</Note>
              )}
            </KvRow>
          </>
        )}
        {target && detail.method === "PG_CANCEL" && status !== "VOID" && (
          <KvRow
            label={
              status === "DONE" || status === "EXECUTING"
                ? "보낸 곳"
                : "보낼 곳"
            }
          >
            {target.methodLabel}
          </KvRow>
        )}
        {execution && !record && (
          <KvRow label="환불한 때">
            {[formatEventTime(execution.executedAt), execution.executedByName]
              .filter(Boolean)
              .join(" · ")}
          </KvRow>
        )}
        {manual && <KvRow label="방법">PG 관리자 화면에서 직접 환불</KvRow>}
        {execution?.pgCancellationId && (
          <KvRow label="PG 취소 번호">
            {execution.pgCancellationId}
            <CopyButton text={execution.pgCancellationId} />
          </KvRow>
        )}
        {record && (
          <>
            <KvRow label="보낸 때">
              {[formatEventTime(record.transferredAt), record.transferredByName]
                .filter(Boolean)
                .join(" · ")}
            </KvRow>
            <KvRow label="보낸 계좌">
              {record.bankName ?? record.bankCode} {record.accountNumberMasked}{" "}
              · {record.holderName}
            </KvRow>
          </>
        )}
        {voided && (
          <KvRow label="처리한 때">
            {[formatEventTime(voided.at), voided.actorName]
              .filter(Boolean)
              .join(" · ")}
          </KvRow>
        )}
      </KvList>
    </PanelSection>
  );
}
