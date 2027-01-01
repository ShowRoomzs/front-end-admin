import { CopyButton } from "@/common/components/Panel/CopyButton";
import { KvList, KvRow } from "@/common/components/Panel/PanelSide";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import {
  FOCUS_RING,
  LINK_CLASS,
  PANEL_BTN,
  PANEL_BTN_SM,
} from "@/common/components/Panel/panelStyle";
import { useGetInfluencerMemberDetail } from "@/features/influencerMember/hooks/useInfluencerMember";
import DocumentCanvas from "@/features/review/components/document/DocumentCanvas";
import PdfPageCanvas from "@/features/review/components/document/PdfPageCanvas";
import { usePdf } from "@/features/review/components/document/usePdf";
import type { ReviewDocument } from "@/features/review/types";
import { SETTLEMENT_QUERY_KEYS } from "@/features/settlement/constants/params";
import { adminSettlementService } from "@/features/settlement/services/adminSettlementService";
import type {
  SettlementDetail,
  TaxDocument,
} from "@/features/settlement/types";
import { readApiError } from "@/features/settlement/utils/apiError";
import { md, won } from "@/features/settlement/utils/format";
import { DOCUMENT_NAME } from "@/features/settlement/utils/view";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import type { ReactNode } from "react";

/** 파일 종류 — 이름의 확장자, 없으면 응답의 종류 */
function extensionOf(fileName: string | null, type: string) {
  const fromName = fileName?.includes(".")
    ? fileName.slice(fileName.lastIndexOf(".") + 1).toLowerCase()
    : "";
  return fromName || (type.includes("pdf") ? "pdf" : type.split("/")[1] || "");
}

/** 증빙 파일을 받아 화면에서 여는 주소로 바꾼다 — 같은 파일은 화면을 떠날 때까지 한 번만 받는다 */
function useEvidenceFile(settlementId: number, document: TaxDocument) {
  return useQuery({
    queryKey: [
      SETTLEMENT_QUERY_KEYS.FILE,
      settlementId,
      document.documentId,
      document.submittedAt,
    ],
    queryFn: async (): Promise<ReviewDocument> => {
      try {
        const { blob, fileName } =
          await adminSettlementService.downloadTaxDocument(
            settlementId,
            document.documentId
          );
        const extension = extensionOf(fileName ?? document.fileName, blob.type);
        return {
          key: String(document.documentId),
          label: DOCUMENT_NAME[document.type],
          url: URL.createObjectURL(
            extension === "pdf" && !blob.type.includes("pdf")
              ? new Blob([blob], { type: "application/pdf" })
              : blob
          ),
          extension,
        };
      } catch (cause) {
        const { message } = await readApiError(cause);
        throw new Error(message ?? "파일을 불러오지 못했습니다");
      }
    },
    staleTime: Infinity,
    retry: false,
  });
}

/** 왼쪽 자리 전체에서 파일 보기(시안 B2-a · C3-d) — [닫기]나 Esc로 돌아온다 */
export function EvidenceViewer(props: {
  detail: SettlementDetail;
  document: TaxDocument;
  onClose: () => void;
  /** 세금계산서를 확인할 때만 — 「맞아야 하는 값」 */
  children?: ReactNode;
}) {
  const { detail, document, onClose, children } = props;
  const file = useEvidenceFile(detail.settlementId, document);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      // 확인 창이 떠 있으면 Esc는 그 창의 것이다
      if (
        event.key === "Escape" &&
        !window.document.querySelector('[role="dialog"]')
      )
        onClose();
    };
    window.document.addEventListener("keydown", handleKey);
    return () => window.document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <>
      <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-sz-n-200 pl-6 pr-4 text-[13px] font-semibold text-sz-n-900">
        {DOCUMENT_NAME[document.type]}
        <button type="button" className={PANEL_BTN_SM} onClick={onClose}>
          닫기
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        {file.data ? (
          <DocumentCanvas document={file.data} />
        ) : (
          <FileState
            message={file.error?.message}
            onRetry={() => file.refetch()}
          />
        )}
      </div>
      {children && (
        <div className="shrink-0 border-t border-sz-n-200 px-6 py-4">
          {children}
        </div>
      )}
    </>
  );
}

function FileState(props: {
  message: string | undefined;
  onRetry: () => void;
}) {
  if (!props.message) return <PanelEmpty>불러오는 중…</PanelEmpty>;
  return (
    <PanelEmpty
      title="파일을 열지 못했습니다"
      action={
        <button type="button" className={PANEL_BTN} onClick={props.onRetry}>
          다시 불러오기
        </button>
      }
    >
      {props.message}
    </PanelEmpty>
  );
}

const PREVIEW_WIDTH = 444;

/** 제출한 세금계산서 작은 보기 — 누르면 크게 본다 */
function InvoicePreview(props: { file: ReviewDocument; onOpen: () => void }) {
  const { file, onOpen } = props;
  const isPdf = file.extension === "pdf";
  const pdf = usePdf(file.url, isPdf);
  let content: ReactNode = "불러오는 중…";
  if (!isPdf) {
    content = (
      <img
        src={file.url}
        alt="제출한 세금계산서"
        className="max-h-full max-w-full object-contain"
      />
    );
  } else if (pdf.data) {
    content = (
      <PdfPageCanvas
        pdf={pdf.data.pdf}
        pageNumber={1}
        pixelWidth={PREVIEW_WIDTH * 2}
        className="max-h-full max-w-full object-contain"
      />
    );
  } else if (pdf.isError) {
    content = "미리 볼 수 없는 파일입니다. 눌러서 크게 봅니다.";
  }
  return (
    <button
      type="button"
      aria-label="세금계산서 크게 보기"
      onClick={onOpen}
      className={`flex h-[268px] w-full cursor-zoom-in items-center justify-center overflow-hidden rounded-[8px] border border-sz-n-300 bg-white p-2 text-[12px] text-sz-n-600 ${FOCUS_RING}`}
    >
      {content}
    </button>
  );
}

/** 제출한 세금계산서 + 맞아야 하는 값(시안 B2) */
export function InvoiceCheckSection(props: {
  detail: SettlementDetail;
  document: TaxDocument;
  onOpen: () => void;
}) {
  const { detail, document, onOpen } = props;
  const file = useEvidenceFile(detail.settlementId, document);
  return (
    <section className="border-b border-sz-n-200 pb-5 pt-[18px]">
      <h3 className="mb-1.5 flex items-center justify-between text-[13px] font-semibold leading-6 text-sz-n-900">
        제출한 세금계산서
        <button
          type="button"
          className={`${LINK_CLASS} text-[12px] font-normal`}
          onClick={onOpen}
        >
          크게 보기
        </button>
      </h3>
      <div className="grid grid-cols-[minmax(0,444px)_minmax(220px,1fr)] gap-6">
        {file.data ? (
          <InvoicePreview file={file.data} onOpen={onOpen} />
        ) : (
          <div className="flex h-[268px] rounded-[8px] border border-sz-n-300 pt-[60px]">
            <FileState
              message={file.error?.message}
              onRetry={() => file.refetch()}
            />
          </div>
        )}
        <ExpectedValues detail={detail} document={document} />
      </div>
    </section>
  );
}

/** 맞아야 하는 값 — 회원 정보와 정산 금액에서 나온다. 크게 볼 때는 두 줄로 나란히 */
export function ExpectedValues(props: {
  detail: SettlementDetail;
  document: TaxDocument;
  isWide?: boolean;
}) {
  const { detail, document, isWide = false } = props;
  const { data: creator } = useGetInfluencerMemberDetail(
    detail.overview.creatorId
  );
  const supplier =
    document.supplierRegistrationNumber ??
    creator?.business.businessRegistrationNumber;
  const recipient = document.recipient?.registrationNumber;
  const confirmedAt = detail.rail.confirmedAt;
  const missing = <span className="text-sz-n-600">등록된 값 없음</span>;
  const parties = (
    <KvList>
      <KvRow label="공급자">
        {supplier ? (
          <>
            {supplier}
            <CopyButton text={supplier} />
          </>
        ) : (
          missing
        )}
      </KvRow>
      <KvRow label="공급받는자">
        {recipient ? (
          <>
            {recipient}
            <CopyButton text={recipient} />
          </>
        ) : (
          missing
        )}
      </KvRow>
      {confirmedAt && document.submittedAt && (
        <KvRow label="작성일자">
          {md(confirmedAt)} ~ {md(document.submittedAt)}
        </KvRow>
      )}
    </KvList>
  );
  const amounts = (
    <KvList>
      <KvRow label="공급가액">
        {won(document.supplyAmount)}
        <CopyButton text={String(document.supplyAmount)} />
      </KvRow>
      <KvRow label="세액">{won(document.vatAmount)}</KvRow>
      <KvRow label="합계">
        <b className="font-semibold">{won(document.totalAmount)}</b>
      </KvRow>
    </KvList>
  );
  return (
    <div>
      <h4 className="mb-1 text-[13px] font-semibold leading-6 text-sz-n-900">
        맞아야 하는 값
      </h4>
      <div className={isWide ? "grid grid-cols-2 gap-x-8" : undefined}>
        {parties}
        {amounts}
      </div>
    </div>
  );
}
