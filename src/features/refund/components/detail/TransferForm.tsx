import { CopyButton } from "@/common/components/Panel/CopyButton";
import {
  DialogHint,
  DialogLabel,
  DialogSelect,
} from "@/common/components/Dialog/ActionDialog";
import { PanelSection } from "@/common/components/Panel/PanelSide";
import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import { Checkbox } from "@/components/ui/checkbox";
import { MODAL_INPUT } from "@/features/order/components/shared/filterStyle";
import { inquiryPath } from "@/features/order/constants/params";
import { formatWon } from "@/features/order/utils/format";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { useBanks } from "@/features/refund/hooks/useAdminRefund";
import type { RefundTransfer, TransferDraft } from "@/features/refund/types";

function AccountRow(props: { label: string; children: ReactNode }) {
  return (
    <p className="flex items-center py-2 text-[14px] leading-[22px] tabular-nums text-sz-n-900">
      <span className="w-[76px] shrink-0 text-[13px] text-sz-n-600">
        {props.label}
      </span>
      <span>{props.children}</span>
    </p>
  );
}

/** 보낼 계좌 — 소비자가 등록한 계좌를 그대로 보여 준다. 운영자가 은행에서 보낸 뒤 기록만 남긴다. 저장된 계좌가 없으면 직접 적는다 */
export function TransferForm(props: {
  transfer: RefundTransfer;
  amount: number | null;
  consumerName: string | undefined;
  draft: TransferDraft;
  onChange: (draft: TransferDraft) => void;
}) {
  const { transfer, amount, consumerName, draft, onChange } = props;
  const { suggestedAccount, linkedInquiryId, linkedInquiryNumber } = transfer;
  const { data: banks = [] } = useBanks(true);
  const holder = draft.holderName.trim();

  const match =
    consumerName && holder
      ? holder === consumerName
        ? "소비자 이름과 같음"
        : `소비자 이름(${consumerName})과 다름. 보내기 전에 확인하세요`
      : null;

  return (
    <PanelSection title="보낼 계좌">
      {suggestedAccount ? (
        <div className="mt-1 rounded-[8px] border border-sz-n-200 px-3.5 py-1 [&>p+p]:border-t [&>p+p]:border-sz-n-100">
          <AccountRow label="은행">
            {suggestedAccount.bankName ?? suggestedAccount.bankCode}
          </AccountRow>
          <AccountRow label="계좌번호">
            {suggestedAccount.accountNumber}
            <CopyButton text={suggestedAccount.accountNumber} />
          </AccountRow>
          <AccountRow label="예금주">
            {suggestedAccount.holderName}
            {match && (
              <small
                className={cn(
                  "ml-2 text-[12px] leading-[18px]",
                  holder === consumerName
                    ? "text-sz-n-600"
                    : "text-sz-danger-text"
                )}
              >
                {match}
              </small>
            )}
          </AccountRow>
          {amount !== null && (
            <AccountRow label="금액">
              {formatWon(amount)}
              <CopyButton text={String(amount)} />
            </AccountRow>
          )}
        </div>
      ) : (
        <div className="[&>label:first-child]:mt-0">
          <DialogLabel htmlFor="transfer-bank" required>
            은행
          </DialogLabel>
          <DialogSelect
            id="transfer-bank"
            value={draft.bankCode}
            onChange={(event) =>
              onChange({ ...draft, bankCode: event.target.value })
            }
          >
            <option value="">선택</option>
            {banks.map((bank) => (
              <option key={bank.code} value={bank.code}>
                {bank.name}
              </option>
            ))}
          </DialogSelect>
          <DialogLabel htmlFor="transfer-account" required>
            계좌번호
          </DialogLabel>
          <div className="flex items-center gap-2">
            <input
              id="transfer-account"
              autoComplete="off"
              inputMode="numeric"
              maxLength={30}
              className={MODAL_INPUT}
              value={draft.accountNumber}
              onChange={(event) =>
                onChange({
                  ...draft,
                  accountNumber: event.target.value.replace(/[^\d-]/g, ""),
                })
              }
            />
            {draft.accountNumber && (
              <span className="shrink-0">
                <CopyButton text={draft.accountNumber} />
              </span>
            )}
          </div>
          <DialogLabel htmlFor="transfer-holder" required>
            예금주
          </DialogLabel>
          <input
            id="transfer-holder"
            autoComplete="off"
            maxLength={50}
            className={MODAL_INPUT}
            value={draft.holderName}
            onChange={(event) =>
              onChange({ ...draft, holderName: event.target.value })
            }
          />
          {match && (
            <DialogHint isInvalid={holder !== consumerName}>{match}</DialogHint>
          )}
          {linkedInquiryId !== null && (
            <p className="mt-2 text-[12px]">
              <PanelLink to={inquiryPath(linkedInquiryId)}>
                계좌를 받은 1:1 문의
                {linkedInquiryNumber && ` ${linkedInquiryNumber}`}
              </PanelLink>
            </p>
          )}
        </div>
      )}
      {amount !== null && (
        <label className="mt-3.5 flex cursor-pointer items-center gap-2 text-[13px] leading-5 text-sz-n-900">
          <Checkbox
            checked={draft.isSent}
            onCheckedChange={(value) =>
              onChange({ ...draft, isSent: value === true })
            }
          />
          은행에서 {formatWon(amount)}을 보냈습니다
        </label>
      )}
    </PanelSection>
  );
}
