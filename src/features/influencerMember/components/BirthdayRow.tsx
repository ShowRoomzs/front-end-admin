import { ModalShell } from "@/common/components/ModalShell/ModalShell";
import { InfoRow } from "@/common/components/Panel/DetailBlocks";
import {
  LINK_CLASS,
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import {
  useGetInfluencerReasonOptions,
  useInfluencerMemberActions,
} from "@/features/influencerMember/hooks/useInfluencerMember";
import type {
  AdminCreatorDetail,
  CreatorPrivacyAccessReason,
} from "@/features/influencerMember/types";
import { creatorName } from "@/features/influencerMember/utils/view";
import {
  ModalBox,
  ModalIntro,
  ModalReasonSelect,
} from "@/features/memberShared/components/panel/MemberActionModals";
import { useState } from "react";

/** 생년월일 — 최고관리자가 이유를 고르면 10분 동안 열린다. 누가 왜 봤는지는 서버가 남긴다 */
export function BirthdayRow({ detail }: { detail: AdminCreatorDetail }) {
  const { identity, unmask: session } = detail;
  const { data: reasons } = useGetInfluencerReasonOptions();
  const { unmask, lock } = useInfluencerMemberActions(detail.creatorId);
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState("");

  const handleClose = () => {
    setIsOpen(false);
    setReason("");
  };

  return (
    <InfoRow label="생년월일">
      {identity.birthday?.replaceAll("-", ".") ?? "—"}
      {session.unmasked ? (
        <button
          type="button"
          className={`${LINK_CLASS} ml-2 text-[12px]`}
          disabled={lock.isPending}
          onClick={() => lock.mutate()}
        >
          다시 가리기
        </button>
      ) : (
        session.allowed && (
          <button
            type="button"
            className={`${LINK_CLASS} ml-2 text-[12px]`}
            onClick={() => setIsOpen(true)}
          >
            보기
          </button>
        )
      )}
      {isOpen && (
        <ModalShell
          isOpen
          title="생년월일 보기"
          width={520}
          onClose={handleClose}
          footer={
            <>
              <button type="button" className={PANEL_BTN} onClick={handleClose}>
                취소
              </button>
              <button
                type="button"
                className={PANEL_BTN_PRIMARY}
                disabled={!reason || unmask.isPending}
                onClick={() =>
                  unmask.mutate(reason as CreatorPrivacyAccessReason, {
                    onSuccess: handleClose,
                  })
                }
              >
                보기
              </button>
            </>
          }
        >
          <ModalIntro>
            <b>{creatorName(detail)}</b>의 생년월일을 엽니다.
          </ModalIntro>
          <ModalReasonSelect
            label="보는 이유"
            reasons={reasons?.privacyUnmaskReasons ?? []}
            value={reason}
            onChange={setReason}
            placeholder="이유 선택"
          />
          <ModalBox>
            10분이 지나거나 이 화면을 떠나면 다시 가려집니다. 누가 언제 왜
            봤는지 처리 이력에 남습니다.
          </ModalBox>
        </ModalShell>
      )}
    </InfoRow>
  );
}
