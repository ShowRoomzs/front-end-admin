import { formatFileSize } from "@/common/utils/formatFileSize";
import { HOMETAX_URL } from "@/features/changeRequest/constants/params";
import type { ChangeRequestDetailInfo } from "@/features/changeRequest/services/changeRequestService";
import { resolveRequester } from "@/features/changeRequest/utils/requester";
import { getBusinessNumber } from "@/features/changeRequest/utils/values";
import DocumentCanvas from "@/features/review/components/document/DocumentCanvas";
import DocumentTabs from "@/features/review/components/document/DocumentTabs";
import { ReviewCopyButton } from "@/features/review/components/ReviewParts";
import { ReviewEmpty } from "@/features/review/components/ReviewShell";
import { REVIEW_BTN } from "@/features/review/constants/style";
import type { ReviewDocument } from "@/features/review/types";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";

/** 왼쪽 칸 — 제출 서류. 처음부터 크게 보이고, 여러 장이면 이름이나 ← → 키로 바꾼다 */
export default function EvidenceViewer(props: {
  detail: ChangeRequestDetailInfo;
  /** 승인 · 반려 창이 떠 있다 */
  isPaused: boolean;
}) {
  const { detail, isPaused } = props;
  const [index, setIndex] = useState(0);
  const files = [detail.evidence, ...(detail.additionalEvidences ?? [])].filter(
    (file) => !!file?.fileUrl
  );

  if (files.length === 0) {
    return detail.type === "CREATOR_TAX_TYPE" ? (
      <HometaxCard detail={detail} />
    ) : (
      <ReviewEmpty title="제출 서류가 없습니다" />
    );
  }

  const documents = files.map(
    (file, position): ReviewDocument => ({
      key: String(position),
      label: file.documentLabel,
      url: file.fileUrl!,
      extension: file.extension || undefined,
    })
  );
  const file = files[index];
  const info = [
    file.extension?.toUpperCase(),
    file.fileSizeBytes && formatFileSize(file.fileSizeBytes),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-sz-n-200 bg-white px-3.5 text-[13px]">
        {documents.length > 1 ? (
          <DocumentTabs
            documents={documents}
            index={index}
            onChange={setIndex}
            isPaused={isPaused}
          />
        ) : (
          <b className="font-semibold text-sz-n-900">{documents[0].label}</b>
        )}
        <small className="ml-auto shrink-0 text-[12px] text-sz-n-600">
          {info}
        </small>
      </div>
      <DocumentCanvas key={documents[index].key} document={documents[index]} />
    </>
  );
}

/** 시안 A6 `.hq` — 서류를 받지 않는 요청. 서류 자리에 홈택스에서 확인할 번호를 보인다 */
function HometaxCard({ detail }: { detail: ChangeRequestDetailInfo }) {
  const number = getBusinessNumber(detail);
  return (
    <div className="flex flex-1 items-center justify-center bg-sz-n-200 p-4 break-keep">
      <div className="w-[372px] max-w-full rounded-[8px] border border-sz-n-300 bg-white p-6">
        <p className="text-[13px] leading-5 text-sz-n-700">
          제출 서류가 없는 요청입니다. 홈택스 「사업자상태 조회」에서 아래
          번호로 확인합니다.
        </p>
        <p className="mt-[18px] text-[12px] text-sz-n-600">
          {resolveRequester(detail).name}의 사업자등록번호
        </p>
        <p className="text-[24px] leading-[34px] font-semibold text-sz-n-900 tabular-nums">
          {number ?? "—"}
        </p>
        <div className="mt-3.5 flex gap-1.5">
          {number && (
            <ReviewCopyButton value={number} className={REVIEW_BTN}>
              번호 복사
            </ReviewCopyButton>
          )}
          <HometaxLink className={REVIEW_BTN} />
        </div>
      </div>
    </div>
  );
}

export function HometaxLink({ className }: { className: string }) {
  return (
    <a
      href={HOMETAX_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`${className} gap-0.5`}
    >
      홈택스 열기
      <ArrowUpRight className="size-3.5" aria-hidden />
    </a>
  );
}
