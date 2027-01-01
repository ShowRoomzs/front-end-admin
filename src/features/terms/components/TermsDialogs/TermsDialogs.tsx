import { ActionDialog } from "@/common/components/Dialog/ActionDialog";
import { KvList, KvRow } from "@/common/components/Panel/PanelSide";
import {
  TERMS_TARGET_APP,
  TERMS_UNFAVORABLE_NOTICE_DAYS,
} from "@/features/terms/constants/params";
import type { TermsDraft } from "@/features/terms/types/draft";
import type {
  TermsTarget,
  TermsVersionHistoryItem,
} from "@/features/terms/types/terms";
import { dotDate } from "@/features/terms/utils/termsDate";
import type { ReactNode } from "react";

const FIXED_NOTE = "등록한 본문은 고칠 수 없습니다.";

/** 등록하면 알림이 어디로 가는지 */
function noticeText(target: TermsTarget, isRevision: boolean) {
  return isRevision
    ? `${TERMS_TARGET_APP[target]}에 알림이 바로 갑니다. ${FIXED_NOTE}`
    : `시행일부터 가입 화면에 보입니다. 첫 버전이라 알림은 가지 않습니다. ${FIXED_NOTE}`;
}

const Note = (props: { children: ReactNode }) => (
  <p className="mt-2 text-[12px] leading-[19px] text-sz-n-600">
    {props.children}
  </p>
);

export function RegisterDialog(props: {
  name: string;
  target: TermsTarget;
  draft: TermsDraft;
  isRevision: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { name, target, draft, isRevision, ...rest } = props;
  return (
    <ActionDialog
      title={isRevision ? "새 버전 등록" : "첫 버전 등록"}
      confirmLabel="등록"
      {...rest}
    >
      <KvList>
        <KvRow label="문서">{name}</KvRow>
        <KvRow label="버전">v{draft.versionNumber}</KvRow>
        <KvRow label="시행일">{dotDate(draft.effectiveDate)} 00:00</KvRow>
        {draft.isUnfavorable && (
          <KvRow label="고지 기간">
            {TERMS_UNFAVORABLE_NOTICE_DAYS}일 · 이용자에게 불리한 변경
          </KvRow>
        )}
      </KvList>
      <Note>{noticeText(target, isRevision)}</Note>
    </ActionDialog>
  );
}

export function DiscardDraftDialog(props: {
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <ActionDialog
      title="작성 취소"
      confirmLabel="작성 취소"
      isDanger
      {...props}
    >
      붙여 넣은 본문과 적은 내용이 지워집니다.
    </ActionDialog>
  );
}

/** 시행 예정 버전의 등록 취소 */
export function CancelRegistrationDialog(props: {
  name: string;
  target: TermsTarget;
  version: TermsVersionHistoryItem;
  /** 취소한 뒤 이어지는 버전 */
  previous: TermsVersionHistoryItem | undefined;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { name, target, version, previous, ...rest } = props;
  return (
    <ActionDialog title="등록 취소" confirmLabel="등록 취소" isDanger {...rest}>
      <KvList>
        <KvRow label="문서">{name}</KvRow>
        <KvRow label="버전">
          {version.version} · {dotDate(version.effectiveDate)} 시행 예정
        </KvRow>
        <KvRow label="취소한 뒤">
          {previous ? `${previous.version} 그대로` : "등록된 버전 없음"}
        </KvRow>
      </KvList>
      <Note>
        {previous && `${TERMS_TARGET_APP[target]}에 취소 알림이 바로 갑니다. `}
        되돌릴 수 없습니다.
      </Note>
    </ActionDialog>
  );
}
