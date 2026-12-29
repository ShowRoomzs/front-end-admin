import { ModalShell } from "@/common/components/ModalShell/ModalShell";
import {
  FOCUS_RING,
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import type { AttachmentSummary } from "@/features/thread/types";
import { getFileIconLabel } from "@/features/thread/utils/attachment";
import { downloadAttachments } from "@/features/thread/utils/download";
import { formatBytes } from "@/features/thread/utils/format";
import { cn } from "@/lib/utils";
import { useState } from "react";
import type { ReactNode } from "react";

const CARD =
  "flex h-14 max-w-full items-center gap-2.5 rounded-[6px] border border-sz-n-200 bg-white pl-[7px] pr-3.5 text-left";

/** 시안 `.ixf > button` — 파일 한 장(42px 그림 · 이름 · 크기) */
export function FileCard(props: {
  name: string;
  meta: ReactNode;
  icon: string;
  imageUrl?: string | null;
}) {
  const { name, meta, icon, imageUrl } = props;
  return (
    <>
      <span className="flex size-[42px] shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-sz-n-100 text-[11px] font-semibold text-sz-n-700">
        {imageUrl ? (
          <img src={imageUrl} alt="" className="size-full object-cover" />
        ) : (
          icon
        )}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[13px] leading-[21px] text-sz-n-900">
          {name}
        </span>
        <span className="block text-[12px] leading-[17px] tabular-nums text-sz-n-600">
          {meta}
        </span>
      </span>
    </>
  );
}

export const FILE_CARD_CLASS = CARD;

/** 메시지에 붙은 파일 — 사진과 영상은 크게 열리고 문서는 내려받는다 */
export default function Attachments(props: {
  items: Array<AttachmentSummary>;
  className?: string;
}) {
  const { items, className } = props;
  const [opened, setOpened] = useState<AttachmentSummary | null>(null);
  if (items.length === 0) return null;
  const sorted = [...items].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
  );

  const handleClick = (item: AttachmentSummary) => {
    if (item.attachmentType !== "DOCUMENT" && item.fileUrl) setOpened(item);
    else void downloadAttachments([item.attachmentId]);
  };

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {sorted.map((item) => {
        const isRejected = item.status === "REJECTED";
        return (
          <button
            key={item.attachmentId}
            type="button"
            disabled={isRejected}
            onClick={() => handleClick(item)}
            className={cn(
              CARD,
              FOCUS_RING,
              "cursor-pointer hover:border-sz-n-400 disabled:cursor-default"
            )}
          >
            <FileCard
              name={item.originalName}
              meta={
                isRejected ? "올리지 못한 파일" : formatBytes(item.sizeBytes)
              }
              icon={getFileIconLabel(item.extension, item.attachmentType)}
              imageUrl={
                item.attachmentType === "IMAGE" && !isRejected
                  ? item.fileUrl
                  : null
              }
            />
          </button>
        );
      })}
      {opened && (
        <MediaDialog attachment={opened} onClose={() => setOpened(null)} />
      )}
    </div>
  );
}

/** 시안 20b A6-c — 사진 · 영상 크게 보기 */
function MediaDialog(props: {
  attachment: AttachmentSummary;
  onClose: () => void;
}) {
  const { attachment, onClose } = props;
  return (
    <ModalShell
      isOpen
      title={attachment.originalName}
      width={720}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={PANEL_BTN} onClick={onClose}>
            닫기
          </button>
          <button
            type="button"
            className={PANEL_BTN_PRIMARY}
            onClick={() => void downloadAttachments([attachment.attachmentId])}
          >
            다운로드
          </button>
        </>
      }
    >
      <div className="flex h-[480px] max-h-[56vh] items-center justify-center">
        {attachment.attachmentType === "VIDEO" ? (
          <video
            src={attachment.fileUrl ?? ""}
            controls
            autoPlay
            className="max-h-full max-w-full bg-black"
          />
        ) : (
          <img
            src={attachment.fileUrl ?? ""}
            alt={attachment.originalName}
            className="size-full object-contain"
          />
        )}
      </div>
    </ModalShell>
  );
}
