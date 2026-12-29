import {
  ModalLabel,
  ModalShell,
} from "@/common/components/ModalShell/ModalShell";
import { CopyButton } from "@/common/components/Panel/CopyButton";
import {
  KvList,
  KvRow,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import {
  PANEL_BTN,
  PANEL_BTN_DANGER,
  PANEL_BTN_PRIMARY,
  TEXT_FAINT,
} from "@/common/components/Panel/panelStyle";
import { DS_FOCUS } from "@/common/constants/dsStyle";
import { MODAL_SELECT_CHEVRON_STYLE } from "@/common/constants/selectStyle";
import { HOMETAX_URL } from "@/features/influencerMember/constants/params";
import {
  TAX_TYPE_LABELS,
  TAX_TYPES,
} from "@/features/influencerMember/constants/taxType";
import { useInfluencerMemberActions } from "@/features/influencerMember/hooks/useInfluencerMember";
import type {
  AdminCreatorDetail,
  CreatorTaxType,
} from "@/features/influencerMember/types";
import { creatorName } from "@/features/influencerMember/utils/view";
import {
  ModalBox,
  ModalIntro,
} from "@/features/memberShared/components/panel/MemberActionModals";
import { Sub } from "@/features/memberShared/components/panel/MemberSections";
import { REASON_DETAIL_MAX_LENGTH } from "@/features/memberShared/constants/params";
import { useState } from "react";
import toast from "@/common/lib/toast";

/**
 * 조회한 유형이 고른 값과 다를 때 — 운영팀이 바로 바꾸는 API가 아직 없어(AF-46) 지금 있는 반려로 알린다.
 * 생기면 이 창을 지우고 [확인 완료]가 조회한 값을 그대로 보낸다
 */
function TaxTypeMismatchModal(props: {
  name: string;
  chosen: string;
  found: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (note: string) => void;
}) {
  const { name, chosen, found, isSubmitting, onClose, onSubmit } = props;
  const [note, setNote] = useState(
    `홈택스에서 조회한 과세유형은 「${found}」입니다. 기본정보에서 과세유형을 다시 골라 주세요.`
  );
  const trimmed = note.trim();

  return (
    <ModalShell
      isOpen
      title="과세유형 반려"
      width={520}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={PANEL_BTN} onClick={onClose}>
            취소
          </button>
          <button
            type="button"
            className={PANEL_BTN_DANGER}
            disabled={isSubmitting || !trimmed}
            onClick={() => onSubmit(trimmed)}
          >
            반려 처리
          </button>
        </>
      }
    >
      <ModalIntro>
        <b>{name}</b>이 고른 유형과 조회한 유형이 다릅니다.
      </ModalIntro>
      <ModalBox>
        고른 유형 {chosen}
        <br />
        조회한 유형 {found}
      </ModalBox>
      <div className="mt-4">
        <ModalLabel required>반려 사유</ModalLabel>
        <textarea
          aria-label="반려 사유"
          maxLength={REASON_DETAIL_MAX_LENGTH}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className={`block min-h-[88px] w-full resize-y rounded-[6px] border border-sz-n-300 bg-white px-2.5 py-2 text-[13px] leading-[1.6] text-sz-n-900 ${DS_FOCUS}`}
        />
      </div>
      <ModalBox>
        운영팀이 유형을 바로 바꾸는 기능은 준비 중입니다. 반려하면 사유가
        인플루언서 알림으로 전달되고, 인플루언서가 과세유형을 다시 고릅니다.
      </ModalBox>
    </ModalShell>
  );
}

/** 과세유형 확인 칸(시안 18 A5) — 홈택스에서 조회한 유형을 고르고 확인을 끝낸다 */
export function TaxTypeSection({ detail }: { detail: AdminCreatorDetail }) {
  const { businessRegistrationNumber: number, taxType } = detail.business;
  const { verifyTaxType, rejectTaxType } = useInfluencerMemberActions(
    detail.creatorId
  );
  const [found, setFound] = useState<CreatorTaxType | "">(taxType ?? "");
  const [isMismatchOpen, setIsMismatchOpen] = useState(false);

  const name = creatorName(detail);
  const chosen = taxType ? TAX_TYPE_LABELS[taxType] : "—";

  const handleConfirm = () => {
    if (found !== taxType) {
      setIsMismatchOpen(true);
      return;
    }
    verifyTaxType.mutate(undefined, {
      onSuccess: () => toast.success(`${name}의 과세유형을 확인했습니다.`),
    });
  };

  return (
    <PanelSection title="과세유형 확인">
      <KvList>
        <KvRow label="등록번호">
          {number ?? "—"}
          {number && <CopyButton text={number} />}
        </KvRow>
        <KvRow label="고른 유형">{chosen}</KvRow>
        <KvRow label="기한">
          <span className={TEXT_FAINT}>준비 중</span>
          <Sub>첫 공구가 끝나는 날</Sub>
        </KvRow>
      </KvList>
      <label className="mt-3 block text-[12px] leading-5 text-sz-n-700">
        홈택스에서 조회한 유형
        <select
          value={found}
          onChange={(event) => setFound(event.target.value as CreatorTaxType)}
          style={MODAL_SELECT_CHEVRON_STYLE}
          className={`mt-1.5 block h-8 w-full cursor-pointer appearance-none rounded-[6px] border border-sz-n-300 bg-white pl-2.5 pr-[30px] text-[13px] text-sz-n-900 hover:border-sz-n-400 ${DS_FOCUS}`}
        >
          {!taxType && <option value="">유형 선택</option>}
          {TAX_TYPES.map((type) => (
            <option key={type} value={type}>
              {TAX_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </label>
      <div className="mt-3 flex gap-2 [&>*]:flex-1">
        <a
          href={HOMETAX_URL}
          target="_blank"
          rel="noreferrer"
          className={PANEL_BTN}
        >
          홈택스 열기 ↗
        </a>
        <button
          type="button"
          className={PANEL_BTN_PRIMARY}
          disabled={!found || verifyTaxType.isPending}
          onClick={handleConfirm}
        >
          확인 완료
        </button>
      </div>
      {isMismatchOpen && found && (
        <TaxTypeMismatchModal
          name={name}
          chosen={chosen}
          found={TAX_TYPE_LABELS[found]}
          isSubmitting={rejectTaxType.isPending}
          onClose={() => setIsMismatchOpen(false)}
          onSubmit={(note) =>
            rejectTaxType.mutate(note, {
              onSuccess: () => {
                toast.success(`${name}의 과세유형을 반려했습니다.`);
                setIsMismatchOpen(false);
              },
            })
          }
        />
      )}
    </PanelSection>
  );
}
