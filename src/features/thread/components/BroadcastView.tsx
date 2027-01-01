import { PanelSide } from "@/common/components/Panel/PanelSide";
import {
  FOCUS_RING,
  FOCUS_RING_INSET,
} from "@/common/components/Panel/panelStyle";
import { PanelMain } from "@/common/components/Panel/SplitPanel";
import { formatDateTimeShort } from "@/common/utils/formatDate";
import {
  FILE_CARD_CLASS,
  FileCard,
} from "@/features/thread/components/Attachments";
import type {
  BroadcastDetail,
  BroadcastRecipient,
} from "@/features/thread/broadcastTypes";
import { broadcastService } from "@/features/thread/services/broadcastService";
import { getFileIconLabel } from "@/features/thread/utils/attachment";
import { downloadAttachments } from "@/features/thread/utils/download";
import { formatBytes, splitParagraphs } from "@/features/thread/utils/format";
import { formatRecipientCount } from "@/features/thread/utils/recipients";
import { useState } from "react";

/** 보낸 전체 메시지(시안 20a B1) — 글과 읽은 사람 */
export default function BroadcastView(props: {
  broadcast: BroadcastDetail;
  onOpenChannel: (recipient: BroadcastRecipient) => void;
}) {
  const { broadcast, onOpenChannel } = props;
  const { summary, read, unread, attachments } = broadcast;
  const [isReadShown, setIsReadShown] = useState(unread.length === 0);
  const shown = isReadShown ? read : unread;
  const counts = [
    { label: "읽음", count: read.length, isOn: isReadShown, isRead: true },
    {
      label: "안 읽음",
      count: unread.length,
      isOn: !isReadShown,
      isRead: false,
    },
  ];

  return (
    <>
      <PanelMain hasLeftLine>
        <article className="min-h-0 flex-1 overflow-y-auto px-6 pb-7 pt-5">
          <h2 className="break-keep text-[17px] font-semibold leading-[27px] text-sz-n-900">
            {summary.title}
          </h2>
          <p className="mb-5 border-b border-sz-n-200 pb-4 text-[13px] leading-[21px] tabular-nums text-sz-n-600">
            {[
              formatRecipientCount(summary.brandCount, summary.influencerCount),
              formatDateTimeShort(summary.sentAt),
              summary.operatorName,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <div className="space-y-4 whitespace-pre-line break-keep text-[14px] leading-6 text-sz-n-900 [overflow-wrap:anywhere]">
            {splitParagraphs(broadcast.content).map((text, index) => (
              <p key={index}>{text}</p>
            ))}
          </div>
          {attachments.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {attachments.map((item) => (
                <button
                  key={item.attachmentId}
                  type="button"
                  onClick={() =>
                    void downloadAttachments(
                      [item.attachmentId],
                      broadcastService.getDownloadUrls
                    )
                  }
                  className={`${FILE_CARD_CLASS} ${FOCUS_RING} cursor-pointer hover:border-sz-n-400`}
                >
                  <FileCard
                    name={item.originalName}
                    meta={formatBytes(item.sizeBytes)}
                    icon={getFileIconLabel(item.extension, item.type)}
                  />
                </button>
              ))}
            </div>
          )}
        </article>
      </PanelMain>
      <PanelSide>
        <div className="flex shrink-0 gap-6 border-b border-sz-n-200 px-6 pb-3 pt-3.5">
          {counts.map((item) => (
            <button
              key={item.label}
              type="button"
              aria-pressed={item.isOn}
              onClick={() => setIsReadShown(item.isRead)}
              className={`cursor-pointer rounded-[6px] text-left text-[13px] leading-5 text-sz-n-900 ${FOCUS_RING}`}
            >
              {item.label}
              <b
                className={`block text-[26px] font-semibold leading-8 tabular-nums ${item.isOn ? "text-sz-accent-600" : ""}`}
              >
                {item.count.toLocaleString()}
              </b>
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {(["BRAND", "INFLUENCER"] as const).map((kind) => {
            const items = shown.filter((item) => item.tab === kind);
            if (items.length === 0) return null;
            return (
              <section
                key={kind}
                className="border-t border-sz-n-200 pb-2 pt-4 first:border-t-0"
              >
                <h3 className="mb-1 px-6 text-[13px] font-semibold leading-5 text-sz-n-900">
                  {kind === "BRAND" ? "브랜드" : "인플루언서"}
                </h3>
                {items.map((item) => (
                  <button
                    key={item.threadId}
                    type="button"
                    onClick={() => onOpenChannel(item)}
                    className={`flex h-10 w-full cursor-pointer items-center justify-between gap-3 px-6 text-left hover:bg-sz-n-50 ${FOCUS_RING_INSET}`}
                  >
                    <span className="truncate text-[14px] text-sz-n-900">
                      {item.name}
                    </span>
                    <span className="shrink-0 text-[13px] tabular-nums text-sz-n-600">
                      {[item.personName, item.phoneNumber]
                        .filter(Boolean)
                        .join(" ")}
                    </span>
                  </button>
                ))}
              </section>
            );
          })}
        </div>
      </PanelSide>
    </>
  );
}
