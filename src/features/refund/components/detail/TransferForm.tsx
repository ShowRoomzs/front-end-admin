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
import { useBanks } from "@/features/refund/hooks/useAdminRefund";
import type { RefundTransfer, TransferDraft } from "@/features/refund/types";

/** 보낼 계좌 — 운영자가 은행에서 보낸 뒤 여기에는 기록만 남긴다 */
export function TransferForm(props: {
  transfer: RefundTransfer;
  amount: number | null;
  consumerName: string | undefined;
  draft: TransferDraft;
  onChange: (draft: TransferDraft) => void;
}) {
  const { transfer, amount, consumerName, draft, onChange } = props;
  const { suggestedAccount, linkedInquiryId } = transfer;
  const { data: banks = [] } = useBanks(true);
  const holder = draft.holderName.trim();

  return (
    <PanelSection title="보낼 계좌">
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
          {/* 목록에 없는 코드여도 소비자가 저장한 은행이 빈칸으로 보이지 않게 한다 */}
          {suggestedAccount &&
            !banks.some((bank) => bank.code === suggestedAccount.bankCode) && (
              <option value={suggestedAccount.bankCode}>
                {suggestedAccount.bankName ?? suggestedAccount.bankCode}
              </option>
            )}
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
        {consumerName && holder && (
          <DialogHint isInvalid={holder !== consumerName}>
            {holder === consumerName
              ? "소비자 이름과 같음"
              : `소비자 이름(${consumerName})과 다름. 보내기 전에 확인하세요`}
          </DialogHint>
        )}
        {linkedInquiryId !== null && (
          <p className="mt-2 text-[12px]">
            <PanelLink to={inquiryPath(linkedInquiryId)}>
              계좌를 받은 1:1 문의
            </PanelLink>
          </p>
        )}
        {amount !== null && (
          <>
            <p className="mt-3 text-[13px]">
              <span className="mr-3 text-sz-n-600">금액</span>
              <b className="font-semibold tabular-nums">{formatWon(amount)}</b>
              <CopyButton text={String(amount)} />
            </p>
            <label className="mt-3 flex cursor-pointer items-center gap-2 text-[13px]">
              <Checkbox
                checked={draft.isSent}
                onCheckedChange={(value) =>
                  onChange({ ...draft, isSent: value === true })
                }
              />
              은행에서 {formatWon(amount)}을 보냈습니다
            </label>
          </>
        )}
      </div>
    </PanelSection>
  );
}
