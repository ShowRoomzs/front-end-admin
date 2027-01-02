import { DueText } from "@/common/components/Panel/DueText";
import {
  KvList,
  KvRow,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import { PANEL_BTN, PANEL_BTN_SM } from "@/common/components/Panel/panelStyle";
import { NowTitle, PanelLink } from "@/common/components/Panel/StatusBlocks";
import { formatFileSize } from "@/common/utils/formatFileSize";
import { parseServerDateTime } from "@/common/utils/formatDate";
import FileRow from "@/features/contract/components/shared/FileRow";
import { labelOf } from "@/features/contract/constants/labels";
import { CONTRACT_LIST_PATH } from "@/features/contract/constants/params";
import { monthDayTime } from "@/features/contract/utils/datetime";
import { formatKRW } from "@/features/contract/utils/format";
import { joinDot } from "@/features/contract/utils/view";
import {
  CLAUSE_SHORT,
  EMERGENCY_OPTIONS,
  HIDE_REASON_OPTIONS,
  ORDER_PATH,
  REJECT_REASON_OPTIONS,
  SETTLEMENT_PATH,
} from "@/features/groupBuy/constants/params";
import {
  ACTOR_LABEL,
  count,
  orderCount,
  salesAmount,
  settlementTransferred,
  TASK_LABEL,
  taskDueAt,
  taskDueUnit,
  taskOf,
  type Detail,
} from "@/features/groupBuy/utils/view";
import {
  threadPath,
  THREAD_PATH,
} from "@/features/memberShared/constants/params";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

interface DetailProps {
  detail: Detail;
}

const Note = (props: { children: ReactNode }) => (
  <p className="mt-1.5 break-keep text-[12px] leading-[18px] text-sz-n-600">
    {props.children}
  </p>
);

/** 사유 이름 앞에 붙는 묶음 — 상세에서는 「효과 단정」만 적는다 */
const AD_LAW_PREFIX = "표시광고법 위반 문구 · ";

const orDash = (text: string | null | undefined) => text || "–";

const TaskDueLabel = ({ detail }: DetailProps) => (
  <DueText
    dueAt={taskDueAt(detail)}
    unit={taskDueUnit(taskOf(detail))}
    isFull
  />
);

const PairThreadRow = ({ detail }: DetailProps) =>
  detail.brand.pairThreadId !== null && (
    <KvRow label="두 사람의 대화">
      <PanelLink to={threadPath(detail.brand.pairThreadId)}>
        스레드 보기
      </PanelLink>
    </KvRow>
  );

/** 오픈 승인 — 자동으로 걸러 주지 않으므로 운영자가 읽고 판단한다 */
function OpenReviewStatus({ detail }: DetailProps) {
  return (
    <>
      <PanelSection title="지금">
        <NowTitle>{TASK_LABEL.OPEN_REVIEW}</NowTitle>
        <KvList labelWidth={116}>
          <KvRow label="승인 기한">
            <TaskDueLabel detail={detail} />
          </KvRow>
        </KvList>
      </PanelSection>
      <PanelSection title="확인할 것">
        <ul className="list-disc space-y-1.5 break-keep pl-4 text-[13px] leading-5 text-sz-n-900">
          <li>효과를 단정하거나 의료적 효능, 최저가를 내세운 문장이 없는지</li>
          <li>본문에 적은 상품과 가격이 계약과 같은지</li>
        </ul>
      </PanelSection>
    </>
  );
}

function RequestStatus({ detail }: DetailProps) {
  const request = detail.activeRequest;
  if (!request) return null;
  const { decisionBasis: basis } = request;
  const isSuspend = request.type === "SUSPEND";
  const since = joinDot(
    basis?.ordersSinceRequest != null &&
      `주문 ${count(basis.ordersSinceRequest)}건`,
    isSuspend &&
      basis?.productInquiries &&
      `상품 문의 ${count(basis.productInquiries.count)}건`,
    !!basis?.soldOutInquiriesSinceRequest &&
      `재입고 문의 ${count(basis.soldOutInquiriesSinceRequest)}건`
  );
  return (
    <PanelSection title="지금">
      <NowTitle>
        {TASK_LABEL[isSuspend ? "SUSPEND_REQUEST" : "EARLY_CLOSE_REQUEST"]}
      </NowTitle>
      <KvList labelWidth={116}>
        <KvRow label="사유">{request.reasonLabel ?? request.reasonCode}</KvRow>
        <KvRow label="설명">{orDash(request.memo)}</KvRow>
        <KvRow label="요청">
          {joinDot(
            ACTOR_LABEL[request.requesterType],
            monthDayTime(request.requestedAt)
          )}
        </KvRow>
        <KvRow label="처리 기한">
          <TaskDueLabel detail={detail} />
        </KvRow>
        {since && <KvRow label="요청 뒤">{since}</KvRow>}
        {isSuspend && <PairThreadRow detail={detail} />}
      </KvList>
    </PanelSection>
  );
}

/** 게시물 노출 중지 — 인플루언서가 고쳤으면 「지금」 할 일이 된다 */
function HiddenStatus({ detail }: DetailProps) {
  const { hidden } = detail.post;
  if (!hidden) return null;
  const isTask = taskOf(detail) === "POST_FIX_REVIEW";
  return (
    <PanelSection title={isTask ? "지금" : "게시물 노출 중지"}>
      {isTask && <NowTitle>{TASK_LABEL.POST_FIX_REVIEW}</NowTitle>}
      <KvList labelWidth={116}>
        {isTask && (
          <>
            <KvRow label="수정">
              {joinDot("인플루언서", monthDayTime(hidden.fixedAt))}
            </KvRow>
            <KvRow label="처리 기한">
              <TaskDueLabel detail={detail} />
            </KvRow>
          </>
        )}
        <KvRow label="중지 사유">
          {labelOf(HIDE_REASON_OPTIONS, hidden.code)?.replace(
            AD_LAW_PREFIX,
            ""
          ) ??
            hidden.label ??
            hidden.code}
        </KvRow>
        <KvRow label="보낸 설명">{orDash(hidden.detail)}</KvRow>
        <KvRow label="중지">
          {joinDot(monthDayTime(hidden.hiddenAt), hidden.hiddenByName)}
        </KvRow>
        {hidden.ordersSinceHidden !== null && (
          <KvRow label="중지 뒤 주문">
            {count(hidden.ordersSinceHidden)}건
          </KvRow>
        )}
        {!isTask && (
          <KvRow label="인플루언서 수정">
            {hidden.fixedAt ? monthDayTime(hidden.fixedAt) : "아직 없음"}
          </KvRow>
        )}
      </KvList>
    </PanelSection>
  );
}

/** 운영자가 중단을 예고한 공구 — 의견이 왔거나 기한이 지나면 「지금」 할 일이 된다 */
function NoticeStatus(
  props: DetailProps & { onOpenAttachment: (attachmentId: number) => void }
) {
  const { detail, onOpenAttachment } = props;
  const notice = detail.adminSuspension;
  if (!notice) return null;
  const { appeal, creatorOpinion } = notice;
  const isTask = taskOf(detail) === "APPEAL_REVIEW";
  const replies = creatorOpinion?.replyCount ?? 0;
  const executeAt = (
    <KvRow label="중단 예정">{monthDayTime(notice.executeScheduledAt)}</KvRow>
  );

  return (
    <>
      {isTask && (
        <PanelSection title="지금">
          <NowTitle>{TASK_LABEL.APPEAL_REVIEW}</NowTitle>
          <KvList labelWidth={116}>
            {executeAt}
            <KvRow label="브랜드 의견">
              {appeal ? appeal.content : "기한까지 내지 않았습니다"}
            </KvRow>
            {appeal && (
              <KvRow label="제출">
                {joinDot(monthDayTime(appeal.submittedAt), detail.brand.name)}
              </KvRow>
            )}
          </KvList>
          {appeal?.attachments.map((file) => (
            <FileRow
              key={file.attachmentId}
              label={file.name}
              fileName={formatFileSize(file.sizeBytes)}
            >
              <button
                type="button"
                className={PANEL_BTN_SM}
                onClick={() => onOpenAttachment(file.attachmentId)}
              >
                다운로드
              </button>
            </FileRow>
          ))}
        </PanelSection>
      )}
      <PanelSection title="예고한 내용">
        <KvList labelWidth={116}>
          <KvRow label="사유">
            {notice.clause
              ? CLAUSE_SHORT[notice.clause]
              : orDash(notice.clauseLabel)}
          </KvRow>
          <KvRow label="설명">{notice.noticeBody}</KvRow>
          <KvRow label="예고">
            {joinDot(monthDayTime(notice.noticedAt), notice.noticedByName)}
          </KvRow>
          {!isTask && executeAt}
          {!appeal && (
            <KvRow label="의견 제출 기한">
              {monthDayTime(notice.appealDeadlineAt)}
            </KvRow>
          )}
        </KvList>
      </PanelSection>
      {!isTask && (
        <PanelSection title="브랜드 의견">
          <p className="break-keep text-[13px] leading-5 text-sz-n-900">
            아직 내지 않았습니다. 기한까지 없으면 지금 자료로 결정합니다.
          </p>
        </PanelSection>
      )}
      <PanelSection title="인플루언서 의견">
        <p className="mb-1 text-[13px] leading-5 text-sz-n-900">
          {replies > 0 ? `답글 ${count(replies)}개. ` : "아직 없습니다. "}
          <PanelLink
            to={
              creatorOpinion ? threadPath(creatorOpinion.threadId) : THREAD_PATH
            }
          >
            운영팀 채널
          </PanelLink>
        </p>
        <KvList labelWidth={116}>
          <PairThreadRow detail={detail} />
        </KvList>
      </PanelSection>
    </>
  );
}

function ExtensionStatus({ detail }: DetailProps) {
  const { extension } = detail;
  if (extension?.status !== "PENDING") return null;
  const day = (at: string) => parseServerDateTime(at).format("MM.DD");
  return (
    <PanelSection title="기간 연장 요청">
      <KvList labelWidth={116}>
        <KvRow label="종료일">
          {day(extension.beforeEndAt)} → {day(extension.afterEndAt)}
        </KvRow>
        {extension.reason && <KvRow label="사유">{extension.reason}</KvRow>}
        <KvRow label="요청">
          {joinDot("브랜드", monthDayTime(extension.requestedAt))}
        </KvRow>
        <KvRow label="인플루언서">
          답 기다리는 중 · {day(extension.respondDeadlineAt)}까지
        </KvRow>
      </KvList>
      <Note>
        인플루언서가 수락하면 바로 바뀝니다. 운영팀이 승인하지 않습니다.
      </Note>
    </PanelSection>
  );
}

/** 해지는 계약 관리에서만 처리한다 */
function TerminationRequest({ detail }: DetailProps) {
  const request = detail.contractTermination;
  if (request?.status !== "PENDING") return null;
  return (
    <PanelSection title="계약 해지 요청">
      <KvList labelWidth={116}>
        <KvRow label="사유">{orDash(request.reasonLabel)}</KvRow>
        {request.memo && <KvRow label="설명">{request.memo}</KvRow>}
        <KvRow label="요청">
          {joinDot(
            request.requesterType && ACTOR_LABEL[request.requesterType],
            monthDayTime(request.requestedAt)
          )}
        </KvRow>
      </KvList>
      <Note>
        해지는 계약 관리에서 처리합니다. 해지되면 이 공구도 종료되고, 반려하면{" "}
        {detail.groupBuy.status === "READY"
          ? `${parseServerDateTime(detail.timeline.startAt).format("MM.DD")}에 예정대로 열립니다.`
          : "준비를 이어 갑니다."}
      </Note>
      <Link
        to={`${CONTRACT_LIST_PATH}/${detail.contract.contractId}`}
        className={`${PANEL_BTN} mt-2`}
      >
        계약 관리에서 처리 ↗
      </Link>
    </PanelSection>
  );
}

function RejectionStatus({ detail }: DetailProps) {
  const { rejection, status } = detail.post;
  if (!rejection || status !== "REJECTED") return null;
  return (
    <PanelSection title="반려 사유">
      <KvList labelWidth={116}>
        <KvRow label="사유">
          {labelOf(REJECT_REASON_OPTIONS, rejection.code) ??
            rejection.label ??
            rejection.code}
        </KvRow>
        <KvRow label="보낸 설명">{orDash(rejection.detail)}</KvRow>
        <KvRow label="반려">
          {joinDot(
            monthDayTime(rejection.rejectedAt),
            rejection.rejectedByName
          )}
        </KvRow>
        <KvRow label="다시 등록">아직 없음</KvRow>
      </KvList>
    </PanelSection>
  );
}

const GATES = {
  STOCK_CONFIRMED: {
    label: "준비 물량",
    done: "확보",
    wait: "브랜드 확인 대기",
  },
  POST_SUBMITTED: { label: "게시물", done: "등록", wait: "등록 대기" },
  OPEN_APPROVED: { label: "오픈 승인", done: null, wait: "아직 없음" },
} as const;

function Readiness({ detail }: DetailProps) {
  // 반려한 뒤에는 「반려 사유」가 다음 할 일을 말해 준다
  if (!detail.readiness || detail.post.status === "REJECTED") return null;
  // 승인할 차례면 승인 버튼이 있으므로 적지 않는다
  const gates = detail.readiness.gates.filter(
    ({ key, done }) => key !== "OPEN_APPROVED" || done
  );
  return (
    <PanelSection title="오픈 준비">
      <KvList labelWidth={116}>
        {gates.map((gate) => {
          const { label, done, wait } = GATES[gate.key];
          return (
            <KvRow key={gate.key} label={label}>
              {!gate.done
                ? gate.state === "REJECTED"
                  ? "다시 등록 대기"
                  : wait
                : joinDot(
                    done,
                    monthDayTime(gate.doneAt),
                    gate.key === "OPEN_APPROVED" && gate.doneByName
                  )}
            </KvRow>
          );
        })}
      </KvList>
    </PanelSection>
  );
}

const OrdersLink = () => <PanelLink to={ORDER_PATH}>주문 보기</PanelLink>;

function EndedStatus({ detail }: DetailProps) {
  const { afterEnd } = detail;
  const settlement = afterEnd?.settlement;
  const orders = afterEnd?.orderClosure;

  if (settlementTransferred(detail)) {
    return (
      <PanelSection title="정산">
        <KvList labelWidth={116}>
          <KvRow label="정산번호">
            {settlement?.settlementId ? (
              <PanelLink to={`${SETTLEMENT_PATH}/${settlement.settlementId}`}>
                {settlement.settlementNumber}
              </PanelLink>
            ) : (
              "아직 없음"
            )}
          </KvRow>
          <KvRow label="판매 금액">{formatKRW(salesAmount(detail))}</KvRow>
          <KvRow label="상태">
            {orDash(
              joinDot(
                settlement?.stageLabel,
                detail.groupBuy.settledAt &&
                  parseServerDateTime(detail.groupBuy.settledAt).format("MM.DD")
              )
            )}
          </KvRow>
        </KvList>
      </PanelSection>
    );
  }

  return (
    <>
      <PanelSection title="주문 완료" action={<OrdersLink />}>
        {orders ? (
          <>
            <KvList labelWidth={116}>
              <KvRow label="전체">{count(orders.totalCount)}건</KvRow>
              <KvRow label="종료">
                {count(orders.closedCount)}건
                {orders.purchaseConfirmedCount !== null &&
                  orders.refundedCount !== null && (
                    <small className="block text-[12px] leading-[18px] text-sz-n-600">
                      구매확정 {count(orders.purchaseConfirmedCount)} · 환불{" "}
                      {count(orders.refundedCount)}
                    </small>
                  )}
              </KvRow>
              <KvRow label="남은 주문">
                {count(orders.unclosedCount)}건
                {orders.unclosed.length > 0 && (
                  <small className="block text-[12px] leading-[18px] text-sz-n-600">
                    {orders.unclosed
                      .map((stage) => `${stage.label} ${count(stage.count)}`)
                      .join(" · ")}
                  </small>
                )}
              </KvRow>
            </KvList>
            <Note>
              남은 주문이 모두 완료되면 정산 관리로 넘어갑니다.
              {settlement?.watch &&
                !settlement.watch.reached &&
                ` ${parseServerDateTime(settlement.watch.dueAt).format("MM.DD")}에도 남아 있으면 운영팀에 알림이 옵니다.`}
            </Note>
          </>
        ) : (
          <p className="text-[13px] leading-5 text-sz-n-600">
            남은 주문 수를 불러오지 못했습니다.
          </p>
        )}
      </PanelSection>
      <PanelSection title="정산 예정">
        <KvList labelWidth={116}>
          <KvRow label="판매 금액">{formatKRW(salesAmount(detail))}</KvRow>
          <KvRow label="인플루언서 리워드">
            {settlement?.preview.rewardAmount == null
              ? "준비 중"
              : formatKRW(settlement.preview.rewardAmount)}
          </KvRow>
        </KvList>
      </PanelSection>
    </>
  );
}

function SuspendedStatus({ detail }: DetailProps) {
  const { closure, afterEnd } = detail;
  if (!closure) return null;
  const { adminBasis, requester } = closure;
  const orders = orderCount(detail);
  const left = afterEnd?.orderClosure?.unclosedCount;
  const reason = adminBasis
    ? adminBasis.clause
      ? CLAUSE_SHORT[adminBasis.clause]
      : (labelOf(EMERGENCY_OPTIONS, adminBasis.emergencyReason) ??
        adminBasis.basisLabel)
    : closure.reasonLabel;

  return (
    <PanelSection title="중단 내용" action={<OrdersLink />}>
      <KvList labelWidth={116}>
        <KvRow label="사유">{orDash(reason)}</KvRow>
        <KvRow label="설명">{orDash(closure.reasonDetail)}</KvRow>
        <KvRow label={requester ? "요청" : "방법"}>
          {requester
            ? joinDot(
                ACTOR_LABEL[requester.type],
                monthDayTime(requester.requestedAt)
              )
            : closure.source === "ADMIN_EMERGENCY"
              ? "바로 중단(긴급)"
              : "중단 예고 뒤 중단"}
        </KvRow>
        <KvRow label={requester ? "승인" : "중단"}>
          {joinDot(monthDayTime(closure.endedAt), closure.decidedByName)}
        </KvRow>
        {closure.decisionReason && (
          <KvRow label={requester ? "결정 사유" : "판정 사유"}>
            {closure.decisionReason}
          </KvRow>
        )}
        {orders !== null && (
          <KvRow label="접수된 주문">
            {joinDot(
              `${count(orders)}건`,
              orders > 0 &&
                left !== undefined &&
                (left > 0 ? `남은 주문 ${count(left)}건` : "모두 완료")
            )}
          </KvRow>
        )}
      </KvList>
    </PanelSection>
  );
}

function TerminatedStatus({ detail }: DetailProps) {
  const termination = detail.contractTermination;
  return (
    <PanelSection title="해지 내용">
      <KvList labelWidth={116}>
        <KvRow label="사유">{orDash(termination?.reasonLabel)}</KvRow>
        {termination?.memo && <KvRow label="설명">{termination.memo}</KvRow>}
        <KvRow label="요청">
          {termination?.requesterType
            ? joinDot(
                ACTOR_LABEL[termination.requesterType],
                monthDayTime(termination.requestedAt)
              )
            : "운영자 결정"}
        </KvRow>
        {/* 동의한 때는 서버에 없다 — 운영자가 동의를 확인하고 해지했다는 것만 안다 */}
        {termination?.requesterType && termination.consentConfirmedAt && (
          <KvRow
            label={`${ACTOR_LABEL[termination.requesterType === "SELLER" ? "CREATOR" : "SELLER"]} 동의`}
          >
            운영팀 채널에서 확인
          </KvRow>
        )}
        <KvRow label="처리">
          {joinDot(
            monthDayTime(detail.groupBuy.endedAt),
            termination?.processedByName
          )}
        </KvRow>
      </KvList>
    </PanelSection>
  );
}

/** 오른쪽 칸 위쪽 — 지금 할 일과 이 공구가 놓인 상태 */
export default function GroupBuyStatus(
  props: DetailProps & { onOpenAttachment: (attachmentId: number) => void }
) {
  const { detail, onOpenAttachment } = props;
  const { status } = detail.groupBuy;

  if (status === "ENDED" || status === "SETTLED") {
    return <EndedStatus detail={detail} />;
  }
  if (status === "SUSPENDED") return <SuspendedStatus detail={detail} />;
  if (status === "TERMINATED") {
    return <TerminatedStatus detail={detail} />;
  }
  return (
    <>
      <RequestStatus detail={detail} />
      {taskOf(detail) === "OPEN_REVIEW" && <OpenReviewStatus detail={detail} />}
      <NoticeStatus detail={detail} onOpenAttachment={onOpenAttachment} />
      <HiddenStatus detail={detail} />
      <ExtensionStatus detail={detail} />
      <TerminationRequest detail={detail} />
      <RejectionStatus detail={detail} />
      <Readiness detail={detail} />
    </>
  );
}
