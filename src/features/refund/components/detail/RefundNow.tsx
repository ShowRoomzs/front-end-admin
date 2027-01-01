import { DueText } from "@/common/components/Panel/DueText";
import { CopyButton } from "@/common/components/Panel/CopyButton";
import {
  KvList,
  KvRow,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import { NowTitle } from "@/common/components/Panel/StatusBlocks";
import { formatEventTime } from "@/common/utils/dueText";
import { Note } from "@/features/order/components/shared/detailParts";
import { formatWon } from "@/features/order/utils/format";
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
  const { rejection } = detail;
  const request = transfer?.accountRequest;
  const isOpen = status === "PENDING" || status === "FAILED";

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
        {isOpen && !isAccountWaiting(detail) && detail.dueAt && (
          <KvRow label={transfer ? "송금 기한" : "환불 기한"}>
            <DueText dueAt={detail.dueAt} unit="business" isFull />
          </KvRow>
        )}
        {isOpen && !transfer && detail.delayCompensation > 0 && (
          <KvRow label="지연배상금">
            오늘 환불하면 {formatWon(detail.delayCompensation)}
          </KvRow>
        )}
        {status === "PENDING" && request?.accountReceivedAt && (
          <KvRow label="계좌 등록">
            {formatEventTime(request.accountReceivedAt)} · 소비자
          </KvRow>
        )}
        {isAccountWaiting(detail) && request?.requestedAt && (
          <KvRow label="등록 요청">
            {formatEventTime(request.requestedAt)} · {request.noticeCount}번
            {request.reasonLabel && <Note>{request.reasonLabel}</Note>}
          </KvRow>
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
        {rejection && (
          <KvRow label="처리한 때">
            {[formatEventTime(rejection.rejectedAt), rejection.operatorName]
              .filter(Boolean)
              .join(" · ")}
          </KvRow>
        )}
      </KvList>
    </PanelSection>
  );
}
