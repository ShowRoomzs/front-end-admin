import { ModalShell } from "@/common/components/ModalShell/ModalShell";
import {
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { useConsumerReasonOptions } from "@/features/consumer/hooks/useConsumerDetail";
import type { UserPrivacyAccessReason } from "@/features/consumer/types/consumerDetail";
import {
  ModalBox,
  ModalIntro,
  ModalReasonSelect,
} from "@/features/memberShared/components/panel/MemberActionModals";
import { useState } from "react";

/** 가린 정보 보기(시안 13 M2) — 이유를 골라야 [보기]가 눌린다 */
export function UnmaskModal(props: {
  nickname: string;
  /** 10분이 지나 가려진 뒤 다시 열 때만 앞서 고른 이유 */
  defaultReason: UserPrivacyAccessReason | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (reason: UserPrivacyAccessReason) => Promise<void>;
}) {
  const { nickname, defaultReason, isSubmitting, onClose, onSubmit } = props;
  const { data: reasons } = useConsumerReasonOptions(true);
  const [reason, setReason] = useState<string>(defaultReason ?? "");

  const handleSubmit = async () => {
    try {
      await onSubmit(reason as UserPrivacyAccessReason);
      onClose();
    } catch {
      // 이유는 공용 알림이 띄우고 창은 그대로 둔다
    }
  };

  return (
    <ModalShell
      isOpen
      title="가린 정보 보기"
      width={520}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={PANEL_BTN} onClick={onClose}>
            취소
          </button>
          <button
            type="button"
            className={PANEL_BTN_PRIMARY}
            disabled={!reason || isSubmitting}
            onClick={handleSubmit}
          >
            보기
          </button>
        </>
      }
    >
      <ModalIntro>
        <b>{nickname}</b>의 이름 · 휴대폰 · 생년월일을 엽니다.
      </ModalIntro>
      <ModalReasonSelect
        label="보는 이유"
        reasons={reasons?.privacyUnmaskReasons ?? []}
        value={reason}
        onChange={setReason}
        placeholder="이유 선택"
      />
      <ModalBox>
        10분이 지나거나 이 화면을 떠나면 다시 가려집니다. 누가 언제 왜 봤는지
        처리 이력에 남습니다.
      </ModalBox>
    </ModalShell>
  );
}
