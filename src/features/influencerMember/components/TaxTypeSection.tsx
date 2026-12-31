import {
  ActionDialog,
  DialogBox,
  DialogHint,
  DialogLabel,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import { CopyButton } from "@/common/components/Panel/CopyButton";
import {
  KvList,
  KvRow,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import {
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
  TEXT_FAINT,
} from "@/common/components/Panel/panelStyle";
import { NowTitle, QuoteBox } from "@/common/components/Panel/StatusBlocks";
import { DS_FOCUS } from "@/common/constants/dsStyle";
import { MODAL_SELECT_CHEVRON_STYLE } from "@/common/constants/selectStyle";
import toast from "@/common/lib/toast";
import { HOMETAX_URL } from "@/features/influencerMember/constants/params";
import {
  TAX_TYPE_LABELS,
  TAX_TYPES,
  taxTypeChangedNotice,
} from "@/features/influencerMember/constants/taxType";
import { useInfluencerMemberActions } from "@/features/influencerMember/hooks/useInfluencerMember";
import type {
  AdminCreatorDetail,
  CreatorTaxType,
} from "@/features/influencerMember/types";
import {
  canChangeTaxType,
  creatorName,
} from "@/features/influencerMember/utils/view";
import { Sub } from "@/features/memberShared/components/panel/MemberSections";
import { REASON_DETAIL_MAX_LENGTH } from "@/features/memberShared/constants/params";
import { withSubjectParticle } from "@/features/thread/utils/format";
import { useState } from "react";
import type { ReactNode } from "react";

/** 홈택스에서 조회한 유형 — 아직 고르지 않았으면 빈 글 */
export type FoundTaxType = CreatorTaxType | "";

/** 시안 18 M5 — 조회한 유형이 고른 값과 다르면 조회한 값으로 바꾸며 확인한다 */
function TaxTypeChangeModal(props: {
  name: string;
  chosen: CreatorTaxType | null | undefined;
  found: CreatorTaxType;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const { name, chosen, found, isSubmitting, onClose, onSubmit } = props;
  return (
    <ActionDialog
      title="과세유형 변경"
      confirmLabel="변경하고 확인 완료"
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={onSubmit}
    >
      <p>
        <b>{name}</b>의 과세유형을 바꿉니다.
      </p>
      <p className="mt-2">
        {chosen ? TAX_TYPE_LABELS[chosen] : "—"} →{" "}
        <b>{TAX_TYPE_LABELS[found]}</b>
      </p>
      <p className="mb-1 mt-4 text-[12px] font-medium leading-5 text-sz-n-600">
        인플루언서에게 가는 알림
      </p>
      <QuoteBox>{taxTypeChangedNotice(found)}</QuoteBox>
      <DialogHint>
        오늘 날짜가 확인일로 남고, 앞으로 확정되는 정산부터 적용됩니다.
      </DialogHint>
    </ActionDialog>
  );
}

/** 운영팀이 유형을 바꾸는 API가 없는 지금 서버 — 반려로 알리고 인플루언서가 다시 고른다 */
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
    <ActionDialog
      title="과세유형 반려"
      confirmLabel="과세유형 반려"
      isDanger
      canConfirm={trimmed !== ""}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() => onSubmit(trimmed)}
    >
      <p>{withSubjectParticle(name)} 고른 유형과 조회한 유형이 다릅니다.</p>
      <DialogBox>
        고른 유형 {chosen}
        <br />
        조회한 유형 {found}
      </DialogBox>
      <DialogLabel htmlFor="tax-type-note" required>
        반려 사유
      </DialogLabel>
      <DialogTextarea
        id="tax-type-note"
        maxLength={REASON_DETAIL_MAX_LENGTH}
        value={note}
        onChange={setNote}
      />
      <DialogBox>
        운영팀이 유형을 바로 바꾸는 기능은 준비 중입니다. 반려하면 사유가
        인플루언서 알림으로 전달되고, 인플루언서가 과세유형을 다시 고릅니다.
      </DialogBox>
    </ActionDialog>
  );
}

/** [확인 완료] — 고른 유형과 같으면 바로 끝나고, 다르면 창이 뜬다 */
export function TaxTypeConfirm(props: {
  detail: AdminCreatorDetail;
  found: FoundTaxType;
}) {
  const { detail, found } = props;
  const { taxType } = detail.business;
  const { verifyTaxType, rejectTaxType } = useInfluencerMemberActions(
    detail.creatorId
  );
  const [isMismatchOpen, setIsMismatchOpen] = useState(false);
  const name = creatorName(detail);
  const canChange = canChangeTaxType(detail);

  // 처리되면 이 버튼이 먼저 사라져 `mutate`의 콜백은 불리지 않는다 — 끝나기를 기다렸다가 알린다
  const handleConfirm = async () => {
    if (!found) return;
    if (found !== taxType) {
      setIsMismatchOpen(true);
      return;
    }
    try {
      await verifyTaxType.mutateAsync(found);
      toast.success(`${name}의 과세유형을 확인했습니다.`);
    } catch {
      // 이유는 공용 알림이 띄운다
    }
  };
  const handleChange = async () => {
    if (!found) return;
    try {
      await verifyTaxType.mutateAsync(found);
      toast.success(`${name}의 과세유형을 바꿨습니다.`);
      setIsMismatchOpen(false);
    } catch {
      // 이유는 공용 알림이 띄우고 창은 그대로 둔다
    }
  };
  const handleReject = async (note: string) => {
    try {
      await rejectTaxType.mutateAsync(note);
      toast.success(`${name}의 과세유형을 반려했습니다.`);
      setIsMismatchOpen(false);
    } catch {
      // 이유는 공용 알림이 띄우고 창은 그대로 둔다
    }
  };

  return (
    <>
      <button
        type="button"
        className={PANEL_BTN_PRIMARY}
        disabled={!found || verifyTaxType.isPending}
        onClick={handleConfirm}
      >
        확인 완료
      </button>
      {isMismatchOpen && found && canChange && (
        <TaxTypeChangeModal
          name={name}
          chosen={taxType}
          found={found}
          isSubmitting={verifyTaxType.isPending}
          onClose={() => setIsMismatchOpen(false)}
          onSubmit={handleChange}
        />
      )}
      {isMismatchOpen && found && !canChange && (
        <TaxTypeMismatchModal
          name={name}
          chosen={taxType ? TAX_TYPE_LABELS[taxType] : "—"}
          found={TAX_TYPE_LABELS[found]}
          isSubmitting={rejectTaxType.isPending}
          onClose={() => setIsMismatchOpen(false)}
          onSubmit={handleReject}
        />
      )}
    </>
  );
}

/** 과세유형 확인 칸(시안 18 A5) — 홈택스에서 조회한 유형을 고른다. [확인 완료]는 맨 아래 버튼 줄에 있다 */
export function TaxTypeSection(props: {
  detail: AdminCreatorDetail;
  found: FoundTaxType;
  onChange: (found: FoundTaxType) => void;
  /** 탈퇴 신청이 함께 있으면 맨 아래 줄은 탈퇴 승인이 쓰므로 여기서 확인한다 */
  confirm?: ReactNode;
}) {
  const { detail, found, onChange, confirm } = props;
  const { businessRegistrationNumber: number, taxType } = detail.business;

  return (
    <PanelSection title={confirm ? "과세유형 확인" : "지금"}>
      {!confirm && <NowTitle>과세유형 확인</NowTitle>}
      <KvList labelWidth={116}>
        <KvRow label="등록번호">
          {number ?? "—"}
          {number && <CopyButton text={number} />}
        </KvRow>
        <KvRow label="고른 유형">
          {taxType ? TAX_TYPE_LABELS[taxType] : "—"}
        </KvRow>
        <KvRow label="기한">
          <span className={TEXT_FAINT}>준비 중</span>
          <Sub>첫 공구 종료일</Sub>
        </KvRow>
      </KvList>
      <label className="mt-3 block text-[12px] leading-5 text-sz-n-700">
        홈택스에서 조회한 유형
        <select
          value={found}
          onChange={(event) => onChange(event.target.value as FoundTaxType)}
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
      <div className="mt-3 flex gap-2">
        <a
          href={HOMETAX_URL}
          target="_blank"
          rel="noreferrer"
          className={PANEL_BTN}
        >
          홈택스 열기 ↗
        </a>
        {confirm}
      </div>
    </PanelSection>
  );
}
