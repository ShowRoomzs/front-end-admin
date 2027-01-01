import {
  ActionDialog,
  DialogHint,
  DialogLabel,
  DialogSelect,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import { PANEL_BTN_SM } from "@/common/components/Panel/panelStyle";
import {
  policyDaysText,
  usePolicyValues,
} from "@/common/hooks/usePolicyValues";
import { formatFileSize } from "@/common/utils/formatFileSize";
import { todayInKst } from "@/common/utils/dueText";
import {
  ACCOUNT_VIEW_REASONS,
  BRAND_INVOICE_MAX_BYTES,
  INVOICE_REJECT_REASONS,
} from "@/features/settlement/constants/params";
import type {
  AccountAccessReason,
  BrandInvoicePayload,
  PayoutAccountSource,
  RedistributePayload,
  SettlementDetail,
  TaxDocument,
} from "@/features/settlement/types";
import { maskAccount, minus, won } from "@/features/settlement/utils/format";
import { cn } from "@/lib/utils";
import { useRef, useState } from "react";
import type { ReactNode } from "react";

const TODAY = () => todayInKst().format("YYYY-MM-DD");

/** 창 첫 문단 — 누구에게 무엇을 하는지 */
export function Lead(props: { children: ReactNode }) {
  return (
    <p className="break-keep text-[13px] leading-[1.7] text-sz-n-700 [&_b]:font-semibold [&_b]:text-sz-n-900">
      {props.children}
    </p>
  );
}

export function DialogInput(props: {
  id: string;
  type?: "text" | "date";
  value: string;
  placeholder?: string;
  maxLength?: number;
  isInvalid?: boolean;
  onChange: (value: string) => void;
}) {
  const { id, type = "text", value, isInvalid, onChange, ...rest } = props;
  return (
    <input
      id={id}
      type={type}
      value={value}
      max={type === "date" ? TODAY() : undefined}
      aria-invalid={isInvalid}
      onChange={(event) => onChange(event.target.value)}
      className={cn(
        "h-8 w-full rounded-[6px] border bg-white px-2.5 text-[13px] tabular-nums text-sz-n-900 outline-none placeholder:text-sz-n-500 focus:border-sz-accent-500",
        isInvalid ? "border-sz-danger-text" : "border-sz-n-300"
      )}
      {...rest}
    />
  );
}

/**
 * M1 다시 보내기 — 확정한 금액 그대로 보낸다. 운영자는 계좌를 적지 않는다.
 * 실패한 뒤 회원이 계좌를 바꿨으면 바꾼 계좌가 기본이고, 앞서 실패한 계좌도 고를 수 있다.
 */
export function ResendDialog(props: {
  detail: SettlementDetail;
  isSubmitting: boolean;
  /** 서버가 거절한 이유(계좌 없음) — 창을 닫지 않고 보인다 */
  serverError: string | null;
  onClose: () => void;
  onSubmit: (payload: RedistributePayload) => void;
}) {
  const { detail, isSubmitting, serverError, onClose, onSubmit } = props;
  const failed = detail.rail.failedPayout!;
  const payout = detail.payouts?.rows.find(
    (row) => row.payoutId === failed.payoutId
  );
  const current = payout?.currentProfileAccount?.accountNumber
    ? payout.currentProfileAccount
    : null;
  const [source, setSource] = useState<PayoutAccountSource>(
    current || !payout?.accountNumber ? "CURRENT_PROFILE" : "PREVIOUS"
  );
  const canChoose =
    !!current &&
    !!payout?.accountNumber &&
    current.accountNumber !== payout.accountNumber;
  const text = (account: typeof current | undefined) =>
    account?.accountNumber
      ? `${account.bankName ?? ""} ${maskAccount(account.accountNumber)}`.trim()
      : null;
  const chosen = text(
    source === "CURRENT_PROFILE" ? (current ?? payout) : payout
  );
  return (
    <ActionDialog
      title="다시 보내기"
      confirmLabel={`${won(failed.amount)} 다시 보내기`}
      canConfirm={chosen !== null}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() =>
        onSubmit({ payoutId: failed.payoutId, accountSource: source })
      }
    >
      <Lead>
        {payout?.payeeName ?? failed.payeeLabel}에게 <b>{won(failed.amount)}</b>
        을 다시 보냅니다.{" "}
        {chosen
          ? `${chosen} 계좌로 보내며, 되돌릴 수 없습니다.`
          : "등록한 계좌가 없어 보낼 수 없습니다."}
      </Lead>
      {canChoose && (
        <>
          <DialogLabel htmlFor="resend-account" required>
            보낼 계좌
          </DialogLabel>
          <DialogSelect
            id="resend-account"
            value={source}
            onChange={(event) =>
              setSource(event.target.value as PayoutAccountSource)
            }
          >
            <option value="CURRENT_PROFILE">{text(current)} · 바꾼 계좌</option>
            <option value="PREVIOUS">{text(payout)} · 실패한 계좌</option>
          </DialogSelect>
        </>
      )}
      {serverError && <DialogHint isInvalid>{serverError}</DialogHint>}
    </ActionDialog>
  );
}

/** M2 세금계산서 승인 — 승인번호는 우리 화면에 적지 않는다 */
export function ApproveDialog(props: {
  detail: SettlementDetail;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const { detail, isSubmitting, onClose, onSubmit } = props;
  const { data: policy } = usePolicyValues();
  return (
    <ActionDialog
      title="세금계산서 승인"
      confirmLabel="승인"
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={onSubmit}
    >
      <Lead>
        {detail.overview.showroomName}의 세금계산서를 승인합니다.{" "}
        {policyDaysText(policy, "settlementPayoutBusinessDays")} 뒤에{" "}
        <b>{won(detail.rail.creatorPayoutAmount)}</b>이 자동으로 지급됩니다.
        되돌릴 수 없습니다.
      </Lead>
    </ActionDialog>
  );
}

const REJECT_MAX_LENGTH = 500;

/** M3 세금계산서 반려 — 서버는 글 하나(500자)만 받아 「사유 — 설명」으로 합쳐 보낸다 */
export function RejectDialog(props: {
  detail: SettlementDetail;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (rejectReason: string) => void;
}) {
  const { detail, isSubmitting, onClose, onSubmit } = props;
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const prefix = reason ? `${reason} — ` : "";
  const maxLength = REJECT_MAX_LENGTH - prefix.length;
  const text = note.trim();
  const isTooLong = text.length > maxLength;
  return (
    <ActionDialog
      title="세금계산서 반려"
      confirmLabel="반려"
      isDanger
      canConfirm={reason !== "" && text !== "" && !isTooLong}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() => onSubmit(prefix + text)}
    >
      <Lead>
        {detail.overview.showroomName}에게 사유를 알리고 다시 제출해 달라고
        합니다. 다시 제출할 때까지 인플루언서 지급은 멈춥니다.
      </Lead>
      <DialogLabel htmlFor="reject-reason" required>
        사유
      </DialogLabel>
      <DialogSelect
        id="reject-reason"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      >
        <option value="" disabled>
          사유 선택
        </option>
        {INVOICE_REJECT_REASONS.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </DialogSelect>
      <DialogLabel
        htmlFor="reject-note"
        required
        counter={`${note.length} / ${maxLength}`}
      >
        인플루언서에게 보낼 설명
      </DialogLabel>
      <DialogTextarea
        id="reject-note"
        value={note}
        onChange={setNote}
        maxLength={maxLength}
        isInvalid={isTooLong}
        placeholder="무엇을 어떻게 고쳐야 하는지 적습니다"
      />
    </ActionDialog>
  );
}

/** 24자리(줄표는 있어도 없어도 된다) — 앞 8자리는 날짜, 나머지는 숫자와 영어 소문자 */
function approvalDigits(value: string): string | null {
  const digits = value.replace(/[\s-]/g, "").toLowerCase();
  return /^\d{8}[0-9a-z]{16}$/.test(digits) ? digits : null;
}

function approvalError(value: string): string | null {
  if (value.trim() === "" || approvalDigits(value)) return null;
  return "승인번호는 24자리입니다.";
}

export interface BrandInvoiceErrors {
  file: string | null;
  approvalNumber: string | null;
}

/** M5 · M10 수수료 · 수정세금계산서 등록 — 등록한 뒤에는 바꿀 수 없다 */
export function RegisterDialog(props: {
  detail: SettlementDetail;
  document: TaxDocument;
  isSubmitting: boolean;
  /** 서버가 거절한 이유 — 해당 칸 아래에 보인다 */
  serverErrors: BrandInvoiceErrors;
  onClose: () => void;
  onSubmit: (payload: BrandInvoicePayload) => void;
}) {
  const { detail, document, isSubmitting, serverErrors, onClose, onSubmit } =
    props;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [approvalNo, setApprovalNo] = useState("");
  const [isTouched, setIsTouched] = useState(false);
  const [issuedDate, setIssuedDate] = useState("");
  // 등록한 뒤에는 바꿀 수 없고 서버가 날짜를 확인하지 않는다
  const isFutureDate = issuedDate > TODAY();
  const isCredit = document.type === "BRAND_TAX_INVOICE_CREDIT";
  const digits = approvalDigits(approvalNo);

  const handleFile = (selected: File | undefined) => {
    if (!selected) return;
    if (!selected.name.toLowerCase().endsWith(".pdf")) {
      setFileError("PDF 파일만 올릴 수 있습니다.");
      return;
    }
    if (selected.size > BRAND_INVOICE_MAX_BYTES) {
      setFileError("10MB까지 올릴 수 있습니다.");
      return;
    }
    setFileError(null);
    setFile(selected);
  };
  const fileMessage = fileError ?? serverErrors.file;
  const approvalMessage =
    (isTouched ? approvalError(approvalNo) : null) ??
    serverErrors.approvalNumber;

  return (
    <ActionDialog
      title={isCredit ? "수정세금계산서 등록" : "수수료 세금계산서 등록"}
      confirmLabel="등록"
      canConfirm={!!file && !!digits && issuedDate !== "" && !isFutureDate}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() =>
        file &&
        digits &&
        onSubmit({
          documentId: document.documentId,
          file,
          approvalNumber: digits.replace(/^(.{8})(.{8})(.{8})$/, "$1-$2-$3"),
          issuedDate,
        })
      }
    >
      <Lead>
        {detail.overview.brandName}에게 발행한{" "}
        <b>
          {isCredit ? minus(document.totalAmount) : won(document.totalAmount)}
        </b>{" "}
        {isCredit ? "수정세금계산서" : "세금계산서"}를 올립니다. 등록하면
        브랜드가 파트너센터에서 다운로드합니다. 등록한 뒤에는 바꿀 수 없습니다.
      </Lead>
      <DialogLabel htmlFor="invoice-file" required>
        발행한 PDF
      </DialogLabel>
      <div
        className={cn(
          "flex min-h-10 items-center justify-between gap-2.5 rounded-[6px] border px-2.5 py-1 text-[13px]",
          fileMessage ? "border-sz-danger-text" : "border-sz-n-300"
        )}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          handleFile(event.dataTransfer.files[0]);
        }}
      >
        <span
          className={cn(
            "min-w-0 truncate",
            file ? "text-sz-n-900" : "text-sz-n-500"
          )}
        >
          {file
            ? `${file.name} · ${formatFileSize(file.size)}`
            : "PDF · 10MB까지"}
        </span>
        <button
          type="button"
          className={PANEL_BTN_SM}
          onClick={() => fileInputRef.current?.click()}
        >
          {file ? "다시 선택" : "파일 선택"}
        </button>
        <input
          ref={fileInputRef}
          id="invoice-file"
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(event) => {
            handleFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
      {fileMessage && <DialogHint isInvalid>{fileMessage}</DialogHint>}
      <DialogLabel htmlFor="invoice-number" required>
        국세청 승인번호
      </DialogLabel>
      <div onBlur={() => setIsTouched(true)}>
        <DialogInput
          id="invoice-number"
          value={approvalNo}
          placeholder="24자리"
          isInvalid={!!approvalMessage}
          onChange={setApprovalNo}
        />
      </div>
      {approvalMessage && <DialogHint isInvalid>{approvalMessage}</DialogHint>}
      <DialogLabel htmlFor="invoice-date" required>
        발행한 날
      </DialogLabel>
      <DialogInput
        id="invoice-date"
        type="date"
        value={issuedDate}
        isInvalid={isFutureDate}
        onChange={setIssuedDate}
      />
      {isFutureDate && (
        <DialogHint isInvalid>오늘까지의 날짜를 입력해 주세요</DialogHint>
      )}
    </ActionDialog>
  );
}

/** M9 계좌번호 보기 — 10분 뒤 다시 가린다 */
export function AccountDialog(props: {
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (reason: AccountAccessReason) => void;
}) {
  const [label, setLabel] = useState("");
  const reason = ACCOUNT_VIEW_REASONS.find((item) => item.label === label);
  return (
    <ActionDialog
      title="계좌번호 보기"
      confirmLabel="보기"
      canConfirm={!!reason}
      isSubmitting={props.isSubmitting}
      onClose={props.onClose}
      onConfirm={() => reason && props.onSubmit(reason.value)}
    >
      <Lead>
        이 정산의 계좌번호를 10분 동안 모두 보여 줍니다. 누가 왜 봤는지 처리
        이력에 남습니다.
      </Lead>
      <DialogLabel htmlFor="account-reason" required>
        열람 사유
      </DialogLabel>
      <DialogSelect
        id="account-reason"
        value={label}
        onChange={(event) => setLabel(event.target.value)}
      >
        <option value="" disabled>
          사유 선택
        </option>
        {ACCOUNT_VIEW_REASONS.map((item) => (
          <option key={item.label}>{item.label}</option>
        ))}
      </DialogSelect>
    </ActionDialog>
  );
}

/** M4 현금영수증 요청 */
export function ReceiptDialog(props: {
  detail: SettlementDetail;
  amount: number;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (message: string) => void;
}) {
  const { detail, amount, isSubmitting, onClose, onSubmit } = props;
  const { showroomName, groupBuyTitle } = detail.overview;
  const [message, setMessage] = useState(
    `안녕하세요, ${showroomName}님. ${groupBuyTitle} 리워드 ${won(amount)}의 현금영수증이 아직 제출되지 않았습니다. 지출증빙용으로 발급해 쇼룸 스튜디오 정산 화면에 올려 주세요.`
  );
  return (
    <ActionDialog
      title="현금영수증 요청"
      confirmLabel="보내기"
      canConfirm={message.trim() !== ""}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() => onSubmit(message.trim())}
    >
      <Lead>
        {showroomName}의 운영팀 채널로 아래 글을 보내고 알림을 보냅니다.
      </Lead>
      <DialogLabel htmlFor="receipt-message" required>
        보낼 글
      </DialogLabel>
      <DialogTextarea
        id="receipt-message"
        value={message}
        maxLength={500}
        onChange={setMessage}
      />
    </ActionDialog>
  );
}

export type RecordKind = "PAY_DONE" | "CLAIM" | "DEPOSIT";

const RECORD_TEXT: Record<RecordKind, { title: string; dateLabel: string }> = {
  PAY_DONE: { title: "지급 완료 처리", dateLabel: "보낸 날" },
  CLAIM: { title: "청구 완료 처리", dateLabel: "청구한 날" },
  DEPOSIT: { title: "입금 완료 처리", dateLabel: "입금된 날" },
};

/** M6 지급 완료 · M7 청구 완료 · 입금 완료 — 밖에서 끝난 일을 남긴다 */
export function RecordDialog(props: {
  kind: RecordKind;
  amount: number;
  /** 돈을 받은 쪽(지급) 또는 보낼 쪽(청구 · 입금) */
  partyName: string;
  isSubmitting: boolean;
  onClose: () => void;
  /** `note`는 참조번호(지급) · 청구한 방법(청구) */
  onSubmit: (date: string, note: string) => void;
}) {
  const { kind, amount, partyName, isSubmitting, onClose, onSubmit } = props;
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const { title, dateLabel } = RECORD_TEXT[kind];
  const isFutureDate = date > TODAY();
  return (
    <ActionDialog
      title={title}
      confirmLabel={title}
      canConfirm={
        date !== "" &&
        !isFutureDate &&
        (kind === "DEPOSIT" || note.trim() !== "")
      }
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() => onSubmit(date, note.trim())}
    >
      {kind === "PAY_DONE" && (
        <Lead>
          결제대행사가 {partyName}에게 <b>{won(amount)}</b>을 보낸 것을 확인한
          뒤에 누릅니다. 여기서는 돈이 나가지 않습니다. 되돌릴 수 없습니다.
        </Lead>
      )}
      {kind === "CLAIM" && (
        <Lead>
          {partyName}에 <b>{won(amount)}</b>을 청구한 뒤에 누릅니다. 여기서
          청구서가 나가지는 않습니다.
        </Lead>
      )}
      {kind === "DEPOSIT" && (
        <Lead>
          {partyName}가 보낸 <b>{won(amount)}</b>을 은행에서 확인한 뒤에
          누릅니다. 되돌릴 수 없습니다.
        </Lead>
      )}
      <DialogLabel htmlFor="record-date" required>
        {dateLabel}
      </DialogLabel>
      <DialogInput
        id="record-date"
        type="date"
        value={date}
        isInvalid={isFutureDate}
        onChange={setDate}
      />
      {isFutureDate && (
        <DialogHint isInvalid>오늘까지의 날짜를 입력해 주세요</DialogHint>
      )}
      {kind === "PAY_DONE" && (
        <>
          <DialogLabel htmlFor="record-reference" required>
            참조번호
          </DialogLabel>
          <DialogInput
            id="record-reference"
            value={note}
            maxLength={100}
            placeholder="결제대행사가 알려 준 번호"
            onChange={setNote}
          />
        </>
      )}
      {kind === "CLAIM" && (
        <>
          <DialogLabel htmlFor="record-method" required>
            청구한 방법
          </DialogLabel>
          <DialogSelect
            id="record-method"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          >
            <option value="" disabled>
              방법 선택
            </option>
            {["이메일", "전화", "내용증명"].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </DialogSelect>
        </>
      )}
    </ActionDialog>
  );
}
