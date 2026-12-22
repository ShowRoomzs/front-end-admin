import { NOTE_CLASS } from "@/common/constants/dsStyle";
import {
  policyDaysText,
  usePolicyValues,
} from "@/common/hooks/usePolicyValues";
import { formatFileSize } from "@/common/utils/formatFileSize";
import Btn from "@/features/contract/components/shared/Btn";
import {
  GbModal,
  MHint,
  MLabel,
  MSelect,
  MTextarea,
  MWarn,
} from "@/features/groupBuy/components/shared/GbParts";
import { useGetInfluencerMemberDetail } from "@/features/influencerMember/hooks/useInfluencerMember";
import { TDim } from "@/features/settlement/components/shared/StlParts";
import { BRAND_INVOICE_MAX_BYTES } from "@/features/settlement/constants/params";
import { adminSettlementService } from "@/features/settlement/services/adminSettlementService";
import type {
  BrandInvoicePayload,
  InvoiceVerifyResult,
  PayoutAccountSource,
  RedistributePayload,
  SettlementDetail,
  TaxDocument,
} from "@/features/settlement/types";
import {
  NETWORK_ERROR_MESSAGE,
  readApiError,
  saveBlob,
} from "@/features/settlement/utils/apiError";
import {
  elapsedDays,
  md,
  won,
  ymd,
  ymdhm,
} from "@/features/settlement/utils/format";
import { accountText, recipientText } from "@/features/settlement/utils/view";
import { cn } from "@/lib/utils";
import dayjs from "dayjs";
import { useRef, useState, type ReactNode } from "react";

/** 모달 본문의 회색 요약 박스 — 중립 안내 상자 `.sec-note`(세 앱 합의 11-21) */
function SummaryBox(props: { children: ReactNode }) {
  return (
    <div
      className={cn(
        NOTE_CLASS,
        "mt-2.5 [&_b]:font-semibold [&_b]:text-sz-n-900"
      )}
    >
      {props.children}
    </div>
  );
}

const INPUT_CLASS =
  "h-8 rounded-[6px] border border-sz-n-300 bg-white px-2.5 py-1.5 text-[13px] text-sz-n-900 outline-none placeholder:text-sz-n-400 focus:border-sz-accent-500 focus:ring-[3px] focus:ring-sz-accent-50";

/** 시안 `.merr` — 형식 오류 · 파일 형식/용량 오류 · 서버가 거절한 이유 */
function MErr(props: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-1.5 text-[11px] text-sz-danger-text">
      {props.children}
    </p>
  );
}

// ── M3 재분배 ────────────────────────────────────────

const ACCOUNT_SOURCE_OPTIONS: Array<{
  value: PayoutAccountSource;
  label: string;
}> = [
  {
    value: "CURRENT_PROFILE",
    label: "회원 정보의 갱신된 계좌 사용",
  },
  {
    value: "PREVIOUS",
    label: "기존 계좌로 재시도",
  },
];

/**
 * 금액을 재계산하지 않는다 — 확정 금액을 그대로 PG에 재지시한다(`POST …/payouts/{payoutId}/redistribute`).
 * 운영자는 계좌를 입력하지 않고 계좌 출처(회원 정보의 갱신된 계좌 · 기존 계좌)만 고른다.
 * 회원 정보의 현재 계좌는 `currentProfileAccount`(어-21)로 요약 칸에 보이고, 기존 계좌와 같으면 그렇게 적는다.
 */
export function RedistributeModal(props: {
  detail: SettlementDetail;
  isPending: boolean;
  /** 서버가 거절한 이유(계좌 없음 등) — 모달을 닫지 않고 아래에 보인다 */
  serverError: string | null;
  onClose: () => void;
  onSubmit: (payload: RedistributePayload) => void;
}) {
  const { detail, isPending, serverError, onClose, onSubmit } = props;
  const failed = detail.rail.failedPayout;
  const payout = detail.payouts?.rows.find(
    (row) => row.payoutId === failed?.payoutId
  );
  const [accountSource, setAccountSource] =
    useState<PayoutAccountSource>("CURRENT_PROFILE");
  if (!failed) return null;
  const days = elapsedDays(failed.failedAt);
  const remaining = Math.max(0, failed.retryLimit - failed.attempt);
  const account = payout ? accountText(payout) : null;
  const currentAccount = payout?.currentProfileAccount
    ? accountText(payout.currentProfileAccount)
    : null;
  return (
    <GbModal
      title="재분배"
      onClose={onClose}
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>
            취소
          </Btn>
          <Btn
            variant="primary"
            isLoading={isPending}
            onClick={() =>
              onSubmit({ payoutId: failed.payoutId, accountSource })
            }
          >
            재분배
          </Btn>
        </>
      }
    >
      <b className="font-semibold text-sz-n-900">
        {payout?.payeeName ?? failed.payeeLabel}
      </b>{" "}
      {failed.payeeLabel} 몫{" "}
      <b className="font-semibold tabular-nums text-sz-n-900">
        {won(failed.amount)}원
      </b>
      을 다시 지급합니다.
      <SummaryBox>
        반환 사유 <b>{failed.failReason ?? failed.failCode ?? "—"}</b> · PG 반환{" "}
        {ymdhm(failed.failedAt)}
        {days !== null && (
          <>
            {" "}
            · <b>{days}일 경과</b>
          </>
        )}
        <br />
        기존 계좌 <span className="tabular-nums">{account ?? "—"}</span>
        <br />
        {/* 옛 응답(필드 없음)이면 줄을 그리지 않는다 — null은 등록 계좌 없음 */}
        {payout?.currentProfileAccount !== undefined && (
          <>
            회원 정보 현재 계좌{" "}
            <span className="tabular-nums">
              {currentAccount ?? "등록 계좌 없음"}
            </span>
            {currentAccount && currentAccount === account && (
              <TDim> — 기존 계좌와 같음</TDim>
            )}
            <br />
          </>
        )}
        확정 금액 <b className="tabular-nums">{won(failed.amount)}원</b>{" "}
        <TDim>— 재계산 없이 그대로 지급</TDim>
      </SummaryBox>
      <MLabel required>지급 계좌</MLabel>
      <MSelect
        aria-label="지급 계좌"
        value={accountSource}
        onChange={(event) =>
          setAccountSource(event.target.value as PayoutAccountSource)
        }
      >
        {ACCOUNT_SOURCE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </MSelect>
      {serverError && <MErr>{serverError}</MErr>}
      <MHint>
        계좌 변경은{" "}
        <b className="font-semibold text-sz-n-900">수취자가 회원 정보에서</b>{" "}
        합니다 — 운영자가 계좌를 입력하지 않습니다.
      </MHint>
      <MWarn>
        재분배는 <b className="font-semibold">PG에 재지시</b>하는 것이며
        플랫폼이 대금을 보관하지 않으므로{" "}
        <b className="font-semibold">즉시 입금되지 않습니다</b>.{" "}
        {/* 서버는 사유와 무관하게 재분배 횟수로만 막는다(attempt ≥ payoutRetryLimit) */}
        {remaining > 0 ? (
          <>
            <b className="font-semibold tabular-nums">{remaining}회</b> 더
            실패하면 PG 재시도가 차단되고{" "}
          </>
        ) : (
          <>재분배 상한에 닿아 </>
        )}
        <b className="font-semibold">수동 이체 절차</b>로 넘어갑니다.
      </MWarn>
    </GbModal>
  );
}

// ── M4 사업자 세금계산서 확인 ─────────────────────────

/**
 * 반려 사유 예시 3종(개편정리 12-09 3절) — 누르면 사유 칸에 문장이 들어가고, 운영자가 고쳐 쓸 수 있다.
 * 서버는 코드 없이 사유 텍스트만 받는다(백엔드 12-20 · 스튜디오에 그대로 보인다).
 */
function rejectTemplates(document: TaxDocument) {
  return [
    {
      key: "amount",
      label: "공급가액 불일치",
      text: `세금계산서의 공급가액이 정산 금액과 다릅니다. 공급가액 ${won(document.supplyAmount)}원 · 부가세 ${won(document.vatAmount)}원으로 다시 발행해 올려 주세요.`,
    },
    {
      key: "notFound",
      label: "국세청 미조회",
      text: "홈택스에서 이 세금계산서가 조회되지 않습니다. 국세청 전송이 끝났는지 확인한 뒤 다시 올려 주세요.",
    },
    {
      key: "unreadable",
      label: "승인번호 판독 불가",
      text: "파일에서 국세청 승인번호를 읽을 수 없습니다. 승인번호가 보이는 원본 파일로 다시 올려 주세요.",
    },
  ];
}

export interface InvoiceVerifySubmit {
  result: InvoiceVerifyResult;
  rejectReason?: string;
  approvalNumber?: string;
}

/**
 * 인플루언서가 올린 세금계산서 파일을 열어 홈택스 「제3자 전자(세금)계산서 조회」에 필요한 값(승인번호 · 작성일자 ·
 * 공급가액 · 양측 사업자번호)을 확인한 뒤 승인 / 반려한다(2026-12-09 · 백엔드 12-20 APPROVE · REJECT).
 * 승인번호는 파일에서 읽어 선택 입력한다 — 승인일 때만 서버가 저장한다.
 */
export function InvoiceVerifyModal(props: {
  detail: SettlementDetail;
  document: TaxDocument;
  isPending: boolean;
  isViewing: boolean;
  onView: () => void;
  onClose: () => void;
  onSubmit: (payload: InvoiceVerifySubmit) => void;
}) {
  const { detail, document, isPending, isViewing, onView, onClose, onSubmit } =
    props;
  const [result, setResult] = useState<InvoiceVerifyResult>("APPROVE");
  const [reason, setReason] = useState("");
  const [approvalNo, setApprovalNo] = useState("");
  const [approvalTouched, setApprovalTouched] = useState(false);
  const { data: policy } = usePolicyValues();
  // 공급자(인플루언서) 사업자번호 — 정산 응답에 없어 인플루언서 상세에서 읽는다. 지금 등록된 값이라
  // 발행 당시 값과 다를 수 있다(사업자번호 변경은 운영팀 채널 요청 → 서버 수정)
  const { data: creator } = useGetInfluencerMemberDetail(
    detail.overview.creatorId
  );
  const supplierRegNumber =
    creator?.business.businessRegistrationNumber ?? null;
  // 인플루언서 세금계산서의 공급받는자는 공구 브랜드다(2026-12-08) — 다른 문서의 운영사 정보로 메우지 않는다
  const recipient = document.recipient;
  const digits = approvalDigits(approvalNo);
  const approvalMessage =
    approvalTouched && approvalNo.trim() !== "" && digits === null
      ? "승인번호는 숫자 24자리입니다."
      : null;
  const trimmedReason = reason.trim();
  const canSubmit =
    result === "APPROVE"
      ? approvalNo.trim() === "" || digits !== null
      : trimmedReason.length > 0;

  return (
    <GbModal
      title={`세금계산서 확인 — ${document.counterpartyName}`}
      onClose={onClose}
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>
            취소
          </Btn>
          <Btn
            variant={result === "APPROVE" ? "primary" : "danger"}
            isLoading={isPending}
            disabled={!canSubmit}
            onClick={() =>
              onSubmit(
                result === "APPROVE"
                  ? {
                      result,
                      approvalNumber: digits
                        ? toApprovalNumber(digits)
                        : undefined,
                    }
                  : { result, rejectReason: trimmedReason }
              )
            }
          >
            {result === "APPROVE" ? "승인" : "반려"}
          </Btn>
        </>
      }
    >
      인플루언서가 올린 세금계산서 파일을 열어{" "}
      <b className="font-semibold text-sz-n-900">
        홈택스 제3자 전자(세금)계산서 조회
      </b>
      로 확인합니다.
      <SummaryBox>
        파일{" "}
        <button
          type="button"
          className="font-semibold text-sz-accent-600 underline underline-offset-2 disabled:text-sz-n-400"
          disabled={isViewing || !document.fileName}
          onClick={onView}
        >
          {isViewing ? "여는 중…" : (document.fileName ?? "파일 없음")}
        </button>
        {document.submittedAt && <> · {md(document.submittedAt)} 제출</>}
        <br />
        작성일자{" "}
        <b className="tabular-nums">
          {document.issuedDate ? ymd(document.issuedDate) : "파일에서 확인"}
        </b>
        {document.approvalNumber && (
          <>
            {" "}
            · 승인번호 <b className="tabular-nums">{document.approvalNumber}</b>
          </>
        )}
        <br />
        공급가액 <b className="tabular-nums">{won(document.supplyAmount)}</b> ·
        부가세 <b className="tabular-nums">{won(document.vatAmount)}</b> · 합계{" "}
        <b className="tabular-nums">{won(document.totalAmount)}원</b>
        <br />
        공급자 {document.counterpartyName}
        {supplierRegNumber && (
          <>
            {" "}
            · <span className="tabular-nums">{supplierRegNumber}</span>{" "}
            <span className="text-[11px] text-sz-n-500">
              (현재 등록 번호 · 발행 당시 값 아님)
            </span>
          </>
        )}
        <br />
        공급받는자{" "}
        {recipientText(recipient) ?? detail.overview.brandName ?? "공구 브랜드"}
      </SummaryBox>
      <MLabel required>확인 결과</MLabel>
      <div className="mt-1 flex gap-4 text-[13px] text-sz-n-900">
        {(
          [
            ["APPROVE", "승인"],
            ["REJECT", "반려"],
          ] as const
        ).map(([value, label]) => (
          <label key={value} className="inline-flex items-center gap-1.5">
            <input
              type="radio"
              name="invoice-verify-result"
              checked={result === value}
              onChange={() => setResult(value)}
            />
            {label}
          </label>
        ))}
      </div>
      {result === "APPROVE" ? (
        <>
          <MLabel>국세청 승인번호 (선택)</MLabel>
          <input
            className={cn(
              INPUT_CLASS,
              "w-full tabular-nums",
              approvalMessage && "border-sz-danger-text"
            )}
            aria-label="국세청 승인번호"
            aria-invalid={Boolean(approvalMessage)}
            placeholder="파일에서 읽은 24자리 · 숫자와 하이픈"
            value={approvalNo}
            onChange={(event) => setApprovalNo(event.target.value)}
            onBlur={() => setApprovalTouched(true)}
          />
          {approvalMessage && <MErr>{approvalMessage}</MErr>}
          <MWarn info>
            승인하면 <b className="font-semibold">지급 보류가 풀리고</b>{" "}
            인플루언서 지급 예정일이{" "}
            <b className="font-semibold">
              승인일 + {policyDaysText(policy, "settlementPayoutBusinessDays")}
            </b>
            로 정해집니다. 스튜디오 [다운로드]도 열립니다.
          </MWarn>
        </>
      ) : (
        <>
          <MLabel required>반려 사유</MLabel>
          <div className="mb-1.5 mt-1 flex flex-wrap gap-1.5">
            {rejectTemplates(document).map((template) => (
              <button
                key={template.key}
                type="button"
                className="h-7 rounded-[6px] border border-sz-n-300 bg-white px-2.5 text-[12px] text-sz-n-700 hover:bg-sz-n-100"
                onClick={() => setReason(template.text)}
              >
                {template.label}
              </button>
            ))}
          </div>
          <MTextarea
            aria-label="반려 사유"
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          <MHint>
            예시를 누르면 문장이 들어갑니다. 사유는{" "}
            <b className="font-semibold text-sz-n-900">쇼룸 스튜디오</b>에
            그대로 표시되고, 인플루언서가 파일을 다시 올립니다.
          </MHint>
        </>
      )}
    </GbModal>
  );
}

// ── M5 브랜드 세금계산서 발행본 등록 ─────────────────

/** 국세청 승인번호 — 숫자 24자리(하이픈은 있어도 없어도 된다) */
function approvalDigits(value: string): string | null {
  const trimmed = value.trim();
  if (!/^[0-9-]+$/.test(trimmed)) return null;
  const digits = trimmed.replace(/-/g, "");
  return digits.length === 24 ? digits : null;
}

/** 서버 형식 `00000000-00000000-00000000`으로 맞춘다 */
function toApprovalNumber(digits: string): string {
  return `${digits.slice(0, 8)}-${digits.slice(8, 16)}-${digits.slice(16)}`;
}

export interface BrandInvoiceErrors {
  file: string | null;
  approvalNumber: string | null;
}

/**
 * 외부 발행 서비스가 없어 운영자가 홈택스에서 발행한 뒤 여기에 등록한다(multipart).
 * 필수 3개(PDF · 승인번호 · 발행일) — 빈 값은 버튼 비활성만, 승인번호 형식 · 파일 형식/용량만 에러 문구.
 */
export function BrandInvoiceModal(props: {
  document: TaxDocument;
  isPending: boolean;
  /** 서버가 거절한 이유 — 해당 칸 아래에 보인다 */
  serverErrors: BrandInvoiceErrors;
  onClose: () => void;
  onSubmit: (payload: BrandInvoicePayload) => void;
}) {
  const { document, isPending, serverErrors, onClose, onSubmit } = props;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [approvalNo, setApprovalNo] = useState("");
  const [approvalTouched, setApprovalTouched] = useState(false);
  const [issuedDate, setIssuedDate] = useState(() =>
    dayjs().format("YYYY-MM-DD")
  );

  const digits = approvalDigits(approvalNo);
  const showApprovalError =
    approvalTouched && approvalNo.trim() !== "" && digits === null;
  const canSubmit = Boolean(file) && digits !== null && issuedDate !== "";

  const handleFile = (selected: File | undefined) => {
    if (!selected) return;
    const isPdf =
      selected.type === "application/pdf" ||
      selected.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setFile(null);
      setFileError("PDF 파일만 등록할 수 있습니다.");
      return;
    }
    if (selected.size > BRAND_INVOICE_MAX_BYTES) {
      setFile(null);
      setFileError("10MB 이하 파일만 등록할 수 있습니다.");
      return;
    }
    setFileError(null);
    setFile(selected);
  };

  const fileMessage = fileError ?? serverErrors.file;
  const approvalMessage = showApprovalError
    ? "승인번호는 숫자 24자리입니다(하이픈은 포함해도 됩니다)."
    : serverErrors.approvalNumber;

  return (
    <GbModal
      title={`${document.typeLabel} 발행본 등록 — ${document.counterpartyName}`}
      onClose={onClose}
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>
            취소
          </Btn>
          <Btn
            variant="primary"
            disabled={!canSubmit}
            isLoading={isPending}
            onClick={() =>
              file &&
              digits &&
              onSubmit({
                documentId: document.documentId,
                file,
                approvalNumber: toApprovalNumber(digits),
                issuedDate,
              })
            }
          >
            등록
          </Btn>
        </>
      }
    >
      운영팀이 <b className="font-semibold text-sz-n-900">홈택스에서 발행한</b>{" "}
      세금계산서를 등록합니다.
      <SummaryBox>
        공급받는자 <b>{document.counterpartyName}</b> · {document.direction}
        <br />
        공급가 <b className="tabular-nums">{won(document.supplyAmount)}</b> ·
        부가세 <b className="tabular-nums">{won(document.vatAmount)}</b> · 발행
        기한 <b className="tabular-nums">{ymd(document.dueDate)}</b>
      </SummaryBox>
      <MLabel required>발행본 PDF</MLabel>
      <div
        className={cn(
          "flex items-center justify-between gap-2.5 rounded-[6px] border border-dashed bg-sz-n-50 px-3 py-2.5",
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
            "min-w-0 truncate text-[12px]",
            file ? "text-sz-n-900" : "text-sz-n-500"
          )}
        >
          {file
            ? `${file.name} · ${formatFileSize(file.size)}`
            : "PDF를 끌어다 놓거나 선택하세요 · 10MB 이하"}
        </span>
        <Btn variant="secondary" onClick={() => fileInputRef.current?.click()}>
          파일 선택
        </Btn>
        <input
          ref={fileInputRef}
          type="file"
          aria-label="발행본 PDF 선택"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(event) => {
            handleFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
      {fileMessage && <MErr>{fileMessage}</MErr>}
      <MLabel required>국세청 승인번호</MLabel>
      <input
        className={cn(
          INPUT_CLASS,
          "w-full tabular-nums",
          approvalMessage && "border-sz-danger-text"
        )}
        aria-label="국세청 승인번호"
        aria-invalid={Boolean(approvalMessage)}
        placeholder="24자리 · 숫자와 하이픈"
        value={approvalNo}
        onChange={(event) => setApprovalNo(event.target.value)}
        onBlur={() => setApprovalTouched(true)}
      />
      {approvalMessage && <MErr>{approvalMessage}</MErr>}
      <MLabel required>발행일</MLabel>
      <input
        type="date"
        aria-label="발행일"
        className={cn(INPUT_CLASS, "w-[160px] tabular-nums")}
        value={issuedDate}
        max={dayjs().format("YYYY-MM-DD")}
        onChange={(event) => setIssuedDate(event.target.value)}
      />
      <MWarn info>
        등록하면 파트너센터 [다운로드]가 열리고 처리 이력에{" "}
        <b className="font-semibold">「발행본 등록 · 운영자」</b>로 남습니다.
        정상 등록된 건에는 이 버튼이 다시 보이지 않습니다(덮어쓰기 방지 · 정정은
        수정세금계산서로).
      </MWarn>
    </GbModal>
  );
}

// ── 원천세 신고 자료(07a 툴바) ───────────────────────

/**
 * 그 달에 인플루언서 몫이 지급된 비사업자 정산을 엑셀로 받는다(`GET …/withholding-report?month=YYYY-MM`).
 * 주민등록번호가 들어 있어 서버가 내려받을 때마다 반출 기록(운영자 · 월 · 행 수)을 남긴다.
 */
export function WithholdingReportModal(props: { onClose: () => void }) {
  const { onClose } = props;
  // 원천세는 지급한 달의 다음 달 10일까지 신고한다 — 기본값은 지난달
  const [month, setMonth] = useState(() =>
    dayjs().subtract(1, "month").format("YYYY-MM")
  );
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const download = async () => {
    setIsPending(true);
    setError(null);
    try {
      const blob =
        await adminSettlementService.downloadWithholdingReport(month);
      saveBlob(blob, `원천세신고자료_${month}.xlsx`);
      onClose();
    } catch (cause) {
      const { message } = await readApiError(cause);
      setError(message ?? NETWORK_ERROR_MESSAGE);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <GbModal
      title="원천세 신고 자료"
      onClose={onClose}
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>
            취소
          </Btn>
          <Btn
            variant="primary"
            disabled={!/^\d{4}-\d{2}$/.test(month)}
            isLoading={isPending}
            onClick={download}
          >
            내려받기
          </Btn>
        </>
      }
    >
      그 달에{" "}
      <b className="font-semibold text-sz-n-900">
        인플루언서 몫이 지급된 비사업자
      </b>{" "}
      정산의 원천징수 합계를 엑셀로 내려받습니다(지급명세서 제출용).
      <MLabel required>지급 월</MLabel>
      <input
        type="month"
        aria-label="지급 월"
        className={cn(INPUT_CLASS, "w-[160px] tabular-nums")}
        value={month}
        max={dayjs().format("YYYY-MM")}
        onChange={(event) => setMonth(event.target.value)}
      />
      {error && <MErr>{error}</MErr>}
      <MWarn>
        파일에 <b className="font-semibold">주민등록번호</b>가 들어 있습니다 —
        내려받을 때마다 반출 기록(운영자 · 월 · 행 수)이 남습니다. 보관 · 전달에
        주의해 주세요.
      </MWarn>
    </GbModal>
  );
}
