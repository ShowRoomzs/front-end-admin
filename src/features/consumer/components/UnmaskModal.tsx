import {
  ActionDialog,
  DialogBox,
} from "@/common/components/Dialog/ActionDialog";
import { useConsumerReasonOptions } from "@/features/consumer/hooks/useConsumerDetail";
import type { UserPrivacyAccessReason } from "@/features/consumer/types/consumerDetail";
import { ReasonSelect } from "@/features/memberShared/components/panel/MemberActionModals";
import { useState, type ReactNode } from "react";

/** 가린 정보 보기(시안 13 M2) — 사유를 골라야 [보기]가 눌린다 */
export function UnmaskModal(props: {
  /** 누구의 무엇을 여는지 — 비우면 소비자의 본인확인 정보 */
  lead?: ReactNode;
  nickname: string;
  /** 이름은 더 가리지 않기로 했다(AF-2). 서버가 아직 가려서 주는 동안만 적는다 */
  isNameMasked: boolean;
  /** 10분이 지나 가려진 뒤 다시 열 때만 앞서 고른 사유 */
  defaultReason: UserPrivacyAccessReason | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (reason: UserPrivacyAccessReason) => Promise<void>;
}) {
  const {
    lead,
    nickname,
    isNameMasked,
    defaultReason,
    isSubmitting,
    onClose,
    onSubmit,
  } = props;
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
    <ActionDialog
      title="가린 정보 보기"
      confirmLabel="보기"
      canConfirm={reason !== ""}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={handleSubmit}
    >
      <p>
        {lead ?? (
          <>
            <b>{nickname}</b>의 {isNameMasked && "이름 · "}휴대폰 · 생년월일을
            엽니다.
          </>
        )}
      </p>
      <ReasonSelect
        label="열람 사유"
        reasons={reasons?.privacyUnmaskReasons ?? []}
        value={reason}
        onChange={setReason}
      />
      <DialogBox>
        10분이 지나거나 이 화면을 떠나면 다시 가려집니다. 누가 언제 왜 봤는지
        처리 이력에 남습니다.
      </DialogBox>
    </ActionDialog>
  );
}
