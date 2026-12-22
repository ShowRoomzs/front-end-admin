import { ModalShell } from "@/common/components/ModalShell/ModalShell";
import {
  FieldLabel,
  ModalHint,
  ModalWarn,
  ReasonTextarea,
} from "@/features/memberShared/components/modals/ModalParts";
import { REASON_DETAIL_MAX_LENGTH } from "@/features/memberShared/constants/params";
import {
  BTN_DANGER,
  BTN_PRIMARY,
  BTN_SECONDARY,
} from "@/features/memberShared/constants/styles";
import { useState } from "react";

/**
 * 과세유형 확인 · 반려(12-10 2-1 · 어드민에서 고칠 것 3절) — 온보딩에서 인플루언서가 고른 과세유형을
 * 운영팀이 홈택스 「사업자등록 상태 조회」로 확인한다. 국세청 상태조회 API는 쓰지 않는다.
 * 사업자 전환 · 과세유형 변경 요청은 변경 요청 화면에서 처리하고, 여기서는 온보딩 값(PENDING)만 다룬다.
 */
export function TaxTypeVerifyModal(props: {
  name: string;
  taxTypeLabel: string;
  businessRegistrationNumber: string | null;
  isPending: boolean;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const {
    name,
    taxTypeLabel,
    businessRegistrationNumber,
    isPending,
    onClose,
    onSubmit,
  } = props;

  return (
    <ModalShell
      isOpen
      title="과세유형 확인"
      width={520}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={BTN_SECONDARY} onClick={onClose}>
            취소
          </button>
          <button
            type="button"
            className={BTN_PRIMARY}
            disabled={isPending}
            onClick={onSubmit}
          >
            확인 완료
          </button>
        </>
      }
    >
      <div className="text-[12px] leading-[1.7] text-sz-n-700">
        <b>{name}</b>이(가) 고른 과세유형 <b>{taxTypeLabel}</b>을(를) 확인
        완료로 기록합니다.
        <ModalWarn tone="info">
          홈택스 <b>사업자등록 상태 조회</b>에서 사업자등록번호{" "}
          <b className="tabular-nums">{businessRegistrationNumber ?? "—"}</b>의
          과세유형이 같은지 먼저 확인하세요. 간이과세자는 세금계산서 발급 가능
          여부까지 맞아야 합니다. 확인일이 기록되고, 그날 이후 확정되는 정산부터
          이 과세유형의 증빙 방식이 적용됩니다.
        </ModalWarn>
      </div>
    </ModalShell>
  );
}

const TAX_TYPE_REJECT_TEMPLATE =
  "홈택스 조회 결과 과세유형이 선택한 값과 다릅니다.";

export function TaxTypeRejectModal(props: {
  name: string;
  taxTypeLabel: string;
  isPending: boolean;
  onClose: () => void;
  onSubmit: (note: string) => void;
}) {
  const { name, taxTypeLabel, isPending, onClose, onSubmit } = props;
  const [note, setNote] = useState("");
  const trimmed = note.trim();

  return (
    <ModalShell
      isOpen
      title="과세유형 반려"
      width={520}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={BTN_SECONDARY} onClick={onClose}>
            취소
          </button>
          <button
            type="button"
            className={BTN_DANGER}
            disabled={isPending || !trimmed}
            onClick={() => onSubmit(trimmed)}
          >
            반려
          </button>
        </>
      }
    >
      <div className="text-[12px] leading-[1.7] text-sz-n-700">
        <b>{name}</b>의 과세유형 <b>{taxTypeLabel}</b>을(를) 반려합니다.
        <FieldLabel required>반려 사유</FieldLabel>
        <ReasonTextarea
          ariaLabel="반려 사유"
          value={note}
          onChange={setNote}
          maxLength={REASON_DETAIL_MAX_LENGTH}
        />
        <ModalHint>
          <button
            type="button"
            className="text-sz-accent-600 underline underline-offset-2"
            onClick={() => setNote(TAX_TYPE_REJECT_TEMPLATE)}
          >
            예시 문장 넣기
          </button>{" "}
          · 입력한 사유가 인플루언서 알림에 그대로 실립니다.
        </ModalHint>
        <ModalWarn tone="info">
          반려하면 인플루언서가 <b>기본정보 관리</b>에서 과세유형을 다시
          고릅니다. 확인 전까지는 정산 증빙 방식이 확정되지 않습니다.
        </ModalWarn>
      </div>
    </ModalShell>
  );
}
