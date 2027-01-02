import {
  KvList,
  KvRow,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import { useGetAdminGroupBuyDetail } from "@/features/groupBuy/hooks/useAdminGroupBuy";
import type { GroupBuyPostStatus } from "@/features/groupBuy/types";
import { DueLabel } from "@/common/components/Panel/DueText";
import { useBusinessHolidays } from "@/common/hooks/useDue";
import { NowTitle, PanelLink } from "@/common/components/Panel/StatusBlocks";
import { ReviewChecks } from "@/features/contract/components/detail/ContractInfo";
import SignatureFields from "@/features/contract/components/detail/SignatureFields";
import FileRow from "@/features/contract/components/shared/FileRow";
import ModusignLink from "@/features/contract/components/shared/ModusignLink";
import {
  ACTOR_LABEL,
  CANCEL_REASONS,
  DECLINE_REASON_LABEL,
  DOCUMENT_LABEL,
  REJECT_REASONS,
  TERMINATION_REASONS,
  labelOf,
} from "@/features/contract/constants/labels";
import {
  GROUP_BUY_LIST_PATH,
  GROUP_BUY_STATUS_LABEL,
  THREAD_PATH,
} from "@/features/contract/constants/params";
import type { AdminContractDetail } from "@/features/contract/types";
import { monthDayTime } from "@/features/contract/utils/datetime";
import type { SignDrafts } from "@/features/contract/utils/signature";
import {
  actorOf,
  lastEventAt,
  handlingDue,
  heldName,
  isSignatureOverdue,
  isStartPast,
  joinDot,
  terminationDue,
} from "@/features/contract/utils/view";
import { LINK_CLASS, PANEL_BTN_SM } from "@/common/components/Panel/panelStyle";
import { cn } from "@/lib/utils";
import { threadPath } from "@/features/memberShared/constants/params";
import type { ReactNode } from "react";

export type UploadType = "SIGNED_PDF" | "AUDIT_TRAIL";

const UPLOAD_TYPES: Array<UploadType> = ["SIGNED_PDF", "AUDIT_TRAIL"];

const Note = (props: { children: ReactNode }) => (
  <p className="mt-1.5 break-keep text-[12px] leading-[18px] text-sz-n-600">
    {props.children}
  </p>
);

const GrayBox = (props: { children: ReactNode }) => (
  <p className="my-1.5 break-keep rounded-[6px] bg-sz-n-100 px-3 py-2.5 text-[13px] leading-5 text-sz-n-900">
    {props.children}
  </p>
);

const heldPartyName = ({ contract }: AdminContractDetail) =>
  heldName(
    contract.sanctionHold,
    contract.brand.name,
    contract.creator?.name ?? null
  );

/** 검토 대기 */
export function ReviewStatus(props: {
  detail: AdminContractDetail;
  onJump: (key: string) => void;
}) {
  const { detail, onJump } = props;
  const holidays = useBusinessHolidays();
  const due = handlingDue(detail.review.requestedAt, holidays);
  const isHeld = !!detail.contract.sanctionHold;

  return (
    <>
      {isHeld ? (
        // 멈춘 동안은 기한이 없어 까닭만 적는다
        <section className="pb-3.5 pt-3">
          <GrayBox>
            {heldPartyName(detail)} 계정이 이용 정지 중이라 승인할 수 없습니다.
            정지가 풀리면 이어서 검토합니다. 반려는 지금도 할 수 있습니다.
          </GrayBox>
        </section>
      ) : (
        <PanelSection title="지금">
          <NowTitle>계약 검토</NowTitle>
          <KvList labelWidth={116}>
            <KvRow label="검토 기한">
              {due && <DueLabel due={due.info} />}
            </KvRow>
          </KvList>
        </PanelSection>
      )}
      <ReviewChecks detail={detail} onJump={onJump} />
    </>
  );
}

interface SignatureEditProps {
  detail: AdminContractDetail;
  drafts: SignDrafts;
  onChangeDrafts: (drafts: SignDrafts) => void;
  error: string | null;
}

const partyNames = ({ contract }: AdminContractDetail) => ({
  brand: contract.brand.name,
  creator: contract.creator?.name ?? "인플루언서",
});

/** 서명 대기 — 모두싸인에서 확인한 서명을 창 없이 바로 적는다 */
export function SigningStatus(props: SignatureEditProps) {
  const { detail, drafts, onChangeDrafts, error } = props;
  const { signature, contract } = detail;
  const isPaused = contract.signatureDeadlinePaused || !!contract.sanctionHold;
  const isOverdue = isSignatureOverdue(detail);

  return (
    <PanelSection title="지금" action={<ModusignLink />}>
      <NowTitle>서명 확인</NowTitle>
      {isPaused && (
        <GrayBox>
          {heldPartyName(detail)} 계정이 이용 정지 중이라 서명 기한이
          멈췄습니다. 정지가 풀리면 멈춘 기간만큼 뒤로 밀립니다.
        </GrayBox>
      )}
      <KvList labelWidth={116}>
        <KvRow label="서명 기한">
          {isPaused ? (
            `멈춤 · ${heldPartyName(detail)} 이용 정지`
          ) : signature.deadlineAt ? (
            <span
              className={cn(
                "tabular-nums",
                isOverdue && "font-semibold text-sz-danger-text"
              )}
            >
              {monthDayTime(signature.deadlineAt)}까지
              {isOverdue && " · 기한 지남"}
            </span>
          ) : (
            "–"
          )}
        </KvRow>
        <KvRow label="마지막 확인">
          {signature.asOf
            ? joinDot(monthDayTime(signature.asOf), signature.asOfActorName)
            : "없음"}
        </KvRow>
      </KvList>
      <SignatureFields
        names={partyNames(detail)}
        drafts={drafts}
        onChange={onChangeDrafts}
        disabled={isOverdue || !detail.permissions.canUpdateSignature}
        error={error}
      />
      <Note>
        {isOverdue
          ? "서명 기한이 지나 저장할 수 없습니다. 두 사람 서명이 모이지 않은 계약은 자동으로 만료됩니다."
          : "모두싸인에서 서명한 사람에 체크하고 서명한 시각을 적습니다. 저장한 시각은 두 사람의 화면에도 보입니다."}
      </Note>
    </PanelSection>
  );
}

/** 두 사람 서명이 끝나 PDF 2개를 올리고 공구를 만들 차례 */
export function CreationStatus(
  props: SignatureEditProps & {
    /** 해지 요청이 함께 있으면 그쪽이 「지금」이라 제목을 그리지 않는다 */
    hasNow: boolean;
    uploadingType: UploadType | null;
    onPickFile: (type: UploadType) => void;
    isEditing: boolean;
    onToggleEdit: () => void;
    isDirty: boolean;
    isSaving: boolean;
    onSave: () => void;
  }
) {
  const { detail, isEditing, uploadingType } = props;
  const { contract, signature, stepper } = detail;
  const names = partyNames(detail);

  return (
    <>
      {props.hasNow && (
        <PanelSection title="지금" action={<ModusignLink />}>
          <NowTitle>공구 생성</NowTitle>
          {contract.sanctionHold && (
            <GrayBox>
              {heldPartyName(detail)} 계정이 이용 정지 중이라 공구를 만들 수
              없습니다. 정지가 풀리면 이어서 진행합니다.
            </GrayBox>
          )}
          <KvList labelWidth={116}>
            <KvRow label="공구 시작">{monthDayTime(contract.startAt)}</KvRow>
          </KvList>
        </PanelSection>
      )}
      <PanelSection title="계약 문서">
        {UPLOAD_TYPES.map((type) => {
          const document = findDocument(detail, type);
          return (
            <FileRow
              key={type}
              label={DOCUMENT_LABEL[type]}
              fileName={document?.fileName ?? "아직 올리지 않음"}
            >
              <button
                type="button"
                className={PANEL_BTN_SM}
                disabled={
                  uploadingType !== null ||
                  !detail.permissions.canUploadDocument
                }
                onClick={() => props.onPickFile(type)}
              >
                {uploadingType === type
                  ? "올리는 중"
                  : document
                    ? "교체"
                    : "파일 선택"}
              </button>
            </FileRow>
          );
        })}
        <Note>
          모두싸인에서 다운로드한 PDF 2개를 올리면 공구를 만들 수 있습니다.
        </Note>
      </PanelSection>
      <PanelSection
        title="서명"
        action={
          <button
            type="button"
            className={`${LINK_CLASS} text-[12px]`}
            onClick={props.onToggleEdit}
          >
            {isEditing ? "취소" : "수정"}
          </button>
        }
      >
        {isEditing ? (
          <>
            <SignatureFields
              names={names}
              drafts={props.drafts}
              onChange={props.onChangeDrafts}
              error={props.error}
            />
            <div className="mt-1.5 flex justify-end">
              <button
                type="button"
                className={PANEL_BTN_SM}
                disabled={!props.isDirty || props.isSaving}
                onClick={props.onSave}
              >
                저장
              </button>
            </div>
          </>
        ) : (
          <KvList labelWidth={116}>
            <KvRow label={names.brand}>
              {monthDayTime(signature.brandSignedAt)}
            </KvRow>
            <KvRow label={names.creator}>
              {monthDayTime(signature.creatorSignedAt)}
            </KvRow>
            <KvRow label="계약 성립">
              {monthDayTime(stepper.establishedAt)}
            </KvRow>
          </KvList>
        )}
      </PanelSection>
    </>
  );
}

const findDocument = (detail: AdminContractDetail, type: UploadType) =>
  detail.documents.find(
    (document) => document.type === type && document.exists
  );

/** 브랜드가 보낸 해지 요청 */
export function TerminationRequestStatus(props: {
  detail: AdminContractDetail;
}) {
  const { detail } = props;
  const { contract, terminationRequest: request } = detail;
  const holidays = useBusinessHolidays();
  if (!request) return null;
  const { due, isStart } = terminationDue(detail, holidays);
  const opponent =
    request.requesterType === "CREATOR" ? "브랜드 의견" : "인플루언서 의견";

  return (
    <PanelSection title="지금">
      <NowTitle>해지 요청</NowTitle>
      <KvList labelWidth={116}>
        <KvRow label="사유">{request.reasonLabel ?? "–"}</KvRow>
        {request.memo && <KvRow label="설명">{request.memo}</KvRow>}
        <KvRow label="요청">
          {joinDot(
            ACTOR_LABEL[request.requesterType],
            monthDayTime(request.requestedAt)
          )}
        </KvRow>
        <KvRow label="처리 기한">
          {due && isStart && due.info.tone !== "over"
            ? `${monthDayTime(contract.startAt)}까지`
            : due && <DueLabel due={due.info} />}
          <small className="block text-[12px] leading-[18px] text-sz-n-600">
            공구가 시작되면 요청이 자동으로 닫힙니다
          </small>
        </KvRow>
        <KvRow label={opponent}>
          <PanelLink to={THREAD_PATH}>운영팀 채널</PanelLink>
        </KvRow>
        {contract.threadId && (
          <KvRow label="두 사람의 대화">
            <PanelLink to={threadPath(contract.threadId)}>
              스레드 보기
            </PanelLink>
          </KvRow>
        )}
      </KvList>
    </PanelSection>
  );
}

/** 준비 중인 공구가 무엇을 기다리는지 */
const PREPARING_POST_LABEL: Partial<Record<GroupBuyPostStatus, string>> = {
  NOT_WRITTEN: "게시물 등록 전",
  WRITING: "게시물 등록 전",
  PENDING_APPROVAL: "게시물 승인 대기",
  REJECTED: "게시물 반려",
};

/** 계약 상세에는 게시물 상태가 없어 공구 상세에서 읽는다 */
function PreparingPostState(props: { groupBuyId: number }) {
  const { data } = useGetAdminGroupBuyDetail(props.groupBuyId);
  const label = data && PREPARING_POST_LABEL[data.post.status];
  return label ? ` · ${label}` : null;
}

/** 요청한 쪽의 상대 — 동의를 확인해야만 처리할 수 있어 처리한 건은 늘 동의한 것이다 */
const consentLabel = (requesterType: string) =>
  requesterType === "CREATOR" ? "브랜드 동의" : "인플루언서 동의";

/** 만들어진 공구 + 계약 문서 */
export function GroupBuyAndDocuments(props: {
  detail: AdminContractDetail;
  hasGroupBuy: boolean;
  onDownload: (type: UploadType) => void;
}) {
  const { detail, hasGroupBuy, onDownload } = props;
  const { groupBuy, stepper, contract } = detail;
  const documents = UPLOAD_TYPES.flatMap((type) => {
    const document = findDocument(detail, type);
    return document ? [{ type, fileName: document.fileName ?? "" }] : [];
  });

  return (
    <>
      {hasGroupBuy && groupBuy.groupBuyId !== null && (
        <PanelSection title="만들어진 공구">
          <KvList labelWidth={116}>
            <KvRow label="공구번호">
              <PanelLink to={`${GROUP_BUY_LIST_PATH}/${groupBuy.groupBuyId}`}>
                {groupBuy.groupBuyNumber}
              </PanelLink>
            </KvRow>
            <KvRow label="공구 상태">
              {joinDot(
                GROUP_BUY_STATUS_LABEL[groupBuy.status ?? ""] ??
                  groupBuy.status,
                groupBuy.status === "READY" &&
                  contract.startAt &&
                  `${monthDayTime(contract.startAt)}에 열림`
              )}
              {groupBuy.status === "PREPARING" && (
                <PreparingPostState groupBuyId={groupBuy.groupBuyId} />
              )}
            </KvRow>
            <KvRow label="계약 성립">
              {monthDayTime(stepper.establishedAt)}
            </KvRow>
          </KvList>
        </PanelSection>
      )}
      {documents.length > 0 && (
        <PanelSection title="계약 문서">
          {documents.map(({ type, fileName }) => (
            <FileRow
              key={type}
              label={DOCUMENT_LABEL[type]}
              fileName={fileName}
            >
              <button
                type="button"
                className={PANEL_BTN_SM}
                onClick={() => onDownload(type)}
              >
                다운로드
              </button>
            </FileRow>
          ))}
        </PanelSection>
      )}
    </>
  );
}

/** 검토 반려 · 거절 · 만료 · 취소 · 해지 — 누가 왜 끝냈는지 */
export function ClosedStatus(props: { detail: AdminContractDetail }) {
  const { detail } = props;
  const { contract, closure, review, signature, cancelRequest, termination } =
    detail;

  switch (contract.status) {
    case "REVIEW_REJECTED": {
      const { rejectReason } = review;
      return (
        <PanelSection title="반려 사유">
          <KvList labelWidth={116}>
            <KvRow label="사유">
              {labelOf(REJECT_REASONS, rejectReason?.code) ??
                rejectReason?.code ??
                "–"}
            </KvRow>
            <KvRow label="브랜드에게 보낸 설명">
              {rejectReason?.detail ?? "–"}
            </KvRow>
            <KvRow label="처리">
              {joinDot(
                monthDayTime(review.rejectedAt),
                actorOf(detail, "REVIEW_REJECTED")
              )}
            </KvRow>
          </KvList>
          {isStartPast(contract.startAt) && (
            <Note>
              공구 시작일이 지났습니다. 브랜드가 날짜를 고쳐 다시 요청해야
              합니다.
            </Note>
          )}
        </PanelSection>
      );
    }
    case "DECLINED":
      return (
        <PanelSection title="거절 내용">
          <KvList labelWidth={116}>
            <KvRow label="거절">
              {joinDot("인플루언서", monthDayTime(closure.closedAt))}
            </KvRow>
            <KvRow label="사유">
              {DECLINE_REASON_LABEL[closure.reasonCode ?? ""] ??
                closure.reasonLabel ??
                "–"}
            </KvRow>
            {closure.memo && <KvRow label="메모">{closure.memo}</KvRow>}
          </KvList>
          <GrayBox>
            모두싸인의 서명 요청은 자동으로 닫히지 않습니다. 모두싸인에서
            취소하세요. <ModusignLink />
          </GrayBox>
        </PanelSection>
      );
    case "EXPIRED": {
      const names = partyNames(detail);
      const signed = (at: string | null) =>
        at ? `${monthDayTime(at)} 서명 · 효력 없음` : "서명하지 않음";
      return (
        <PanelSection title="만료 내용">
          <KvList labelWidth={116}>
            <KvRow label="서명 기한">
              {signature.deadlineAt
                ? `${monthDayTime(signature.deadlineAt)}까지`
                : "–"}
            </KvRow>
            <KvRow label={names.brand}>{signed(signature.brandSignedAt)}</KvRow>
            <KvRow label={names.creator}>
              {signed(signature.creatorSignedAt)}
            </KvRow>
          </KvList>
        </PanelSection>
      );
    }
    case "CANCELED":
      return (
        <PanelSection title="취소 내용">
          <KvList labelWidth={116}>
            <KvRow label="요청">
              {cancelRequest?.requesterType === "ADMIN"
                ? "운영자 결정"
                : joinDot(
                    cancelRequest?.requesterType
                      ? ACTOR_LABEL[cancelRequest.requesterType]
                      : closure.actorType && ACTOR_LABEL[closure.actorType],
                    cancelRequest?.requestChannelLabel,
                    cancelRequest?.requestedAt &&
                      monthDayTime(cancelRequest.requestedAt)
                  ) || "–"}
            </KvRow>
            <KvRow label="사유">
              {labelOf(CANCEL_REASONS, closure.reasonCode) ??
                closure.reasonLabel ??
                "–"}
            </KvRow>
            <KvRow label="전달한 설명">{closure.memo ?? "–"}</KvRow>
            {(cancelRequest?.requesterType === "SELLER" ||
              cancelRequest?.requesterType === "CREATOR") && (
              <KvRow label={consentLabel(cancelRequest.requesterType)}>
                운영팀 채널에서 확인
              </KvRow>
            )}
            <KvRow label="처리">
              {joinDot(
                monthDayTime(cancelRequest?.processedAt ?? closure.closedAt),
                cancelRequest?.processedByName
              )}
            </KvRow>
          </KvList>
        </PanelSection>
      );
    case "TERMINATED": {
      // 해지 결과에는 요청한 때가 없어 이력에서 찾는다
      const requestedAt = lastEventAt(detail, "TERMINATION_REQUESTED");
      return (
        <PanelSection title="해지 내용">
          <KvList labelWidth={116}>
            <KvRow label="요청">
              {termination?.requesterType
                ? joinDot(
                    ACTOR_LABEL[termination.requesterType],
                    requestedAt
                      ? monthDayTime(requestedAt)
                      : termination.requesterName
                  )
                : "운영자 결정"}
            </KvRow>
            <KvRow label="사유">
              {labelOf(TERMINATION_REASONS, termination?.reasonCode) ??
                termination?.reasonLabel ??
                closure.reasonLabel ??
                "–"}
            </KvRow>
            <KvRow label="전달한 설명">
              {termination?.explanation ?? closure.memo ?? "–"}
            </KvRow>
            {(termination?.requesterType === "SELLER" ||
              termination?.requesterType === "CREATOR") && (
              <KvRow label={consentLabel(termination.requesterType)}>
                운영팀 채널에서 확인
              </KvRow>
            )}
            {termination?.groupBuyClosed &&
              detail.groupBuy.groupBuyId !== null && (
                <KvRow label="함께 해지된 공구">
                  <PanelLink
                    to={`${GROUP_BUY_LIST_PATH}/${detail.groupBuy.groupBuyId}`}
                  >
                    {detail.groupBuy.groupBuyNumber}
                  </PanelLink>
                </KvRow>
              )}
            <KvRow label="처리">
              {joinDot(
                monthDayTime(termination?.terminatedAt ?? closure.closedAt),
                termination?.operatorName
              )}
            </KvRow>
          </KvList>
        </PanelSection>
      );
    }
    default:
      return null;
  }
}
