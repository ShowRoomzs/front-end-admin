import {
  ActionDialog,
  DialogLabel,
} from "@/common/components/Dialog/ActionDialog";
import {
  EDITOR_INPUT_CLASS,
  EditorTitle,
} from "@/common/components/Panel/EditorParts";
import { PanelActions, PanelSide } from "@/common/components/Panel/PanelSide";
import {
  LINK_CLASS,
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { PanelMain } from "@/common/components/Panel/SplitPanel";
import toast from "@/common/lib/toast";
import { CardFrame } from "@/features/thread/components/ChannelCard";
import {
  FileButton,
  PickedFiles,
} from "@/features/thread/components/FilePicker";
import { TITLE_MAX_LENGTH } from "@/features/thread/constants/params";
import type { useBroadcastDraft } from "@/features/thread/hooks/useBroadcastDraft";
import { useMockAction } from "@/features/thread/hooks/useChannelExtras";
import {
  broadcastMock,
  type Recipient,
} from "@/features/thread/services/broadcastMock";
import { countRecipients } from "@/features/thread/utils/recipients";
import { useState } from "react";

const CHECK_CLASS = "size-4 shrink-0 accent-sz-accent-600";
const CHECK_ROW =
  "flex h-9 cursor-pointer items-center gap-2.5 text-[14px] text-sz-n-900";

/** 전체 메시지 쓰기(시안 20a B2) — 받는 사람 · 제목 · 내용을 모두 채워야 보낸다 */
export default function BroadcastEditor(props: {
  writer: ReturnType<typeof useBroadcastDraft>;
  recipients: Array<Recipient>;
  onCancel: () => void;
  onSent: (id: number) => void;
}) {
  const { writer, recipients, onCancel, onSent } = props;
  const { files, setFiles, update } = writer;
  const draft = writer.draft ?? { title: "", content: "", recipientIds: [] };
  const [dialog, setDialog] = useState<"send" | "cancel" | null>(null);
  const [name, setName] = useState("");
  const { mutate, isPending } = useMockAction<number>();

  const picked = recipients.filter((item) =>
    draft.recipientIds.includes(item.id)
  );
  const pickedText = countRecipients(picked);
  const canSend =
    draft.title.trim() !== "" &&
    draft.content.trim() !== "" &&
    picked.length > 0;
  const isEmpty =
    !draft.title && !draft.content && picked.length === 0 && files.length === 0;

  const handleSend = () =>
    mutate(
      () =>
        broadcastMock.send({
          title: draft.title.trim(),
          content: draft.content.trim(),
          files: files.map((file) => file.name),
          recipientIds: picked.map((item) => item.id),
        }),
      {
        onSuccess: (id) => {
          toast.success(`${pickedText}에 보냈습니다.`);
          onSent(id);
        },
      }
    );

  /** `from`을 모두 뺀 뒤 `to`를 넣는다. 다른 쪽에서 고른 사람은 그대로 둔다 */
  const replaceIds = (from: Array<string>, to: Array<string>) =>
    update({
      recipientIds: [
        ...draft.recipientIds.filter((id) => !from.includes(id)),
        ...to,
      ],
    });

  return (
    <>
      <PanelMain hasLeftLine>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 pb-4 pt-5 [&>*]:shrink-0">
          <EditorTitle title="전체 메시지 쓰기" />
          <DialogLabel
            htmlFor="broadcast-title"
            required
            counter={`${draft.title.length} / ${TITLE_MAX_LENGTH}`}
          >
            제목
          </DialogLabel>
          <input
            id="broadcast-title"
            value={draft.title}
            maxLength={TITLE_MAX_LENGTH}
            onChange={(event) => update({ title: event.target.value })}
            className={`${EDITOR_INPUT_CLASS} px-3`}
          />
          <DialogLabel htmlFor="broadcast-content" required>
            내용
          </DialogLabel>
          <textarea
            id="broadcast-content"
            value={draft.content}
            onChange={(event) => update({ content: event.target.value })}
            className="min-h-[200px] w-full flex-1 resize-none rounded-[6px] border border-sz-n-300 bg-white px-3 py-2.5 text-[14px] leading-6 text-sz-n-900 outline-none focus:border-sz-accent-500"
          />
          <PickedFiles files={files} onChange={setFiles} />
          <div className="mt-2.5">
            <FileButton files={files} onChange={setFiles} />
          </div>
        </div>
        <PanelActions>
          <button
            type="button"
            className={PANEL_BTN}
            onClick={() => (isEmpty ? onCancel() : setDialog("cancel"))}
          >
            취소
          </button>
          <button
            type="button"
            className={PANEL_BTN_PRIMARY}
            disabled={!canSend}
            onClick={() => setDialog("send")}
          >
            보내기
          </button>
        </PanelActions>
      </PanelMain>
      <PanelSide>
        <div className="shrink-0 px-6 pb-2 pt-5">
          <h2 className="mb-2 text-[17px] font-semibold leading-6 text-sz-n-900">
            받는 사람
            {picked.length > 0 && (
              <b className="ml-1.5 font-semibold tabular-nums text-sz-accent-600">
                {picked.length.toLocaleString()}
              </b>
            )}
          </h2>
          <input
            type="search"
            aria-label="받는 사람 이름 검색"
            placeholder="이름 검색"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={`${EDITOR_INPUT_CLASS} w-full px-3`}
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {(["BRAND", "INFLUENCER"] as const).map((kind) => (
            <RecipientGroup
              key={kind}
              kind={kind}
              recipients={recipients.filter((item) => item.kind === kind)}
              pickedIds={draft.recipientIds}
              name={name.trim()}
              onReplace={replaceIds}
            />
          ))}
        </div>
      </PanelSide>
      {dialog === "send" && (
        <ActionDialog
          title="전체 메시지 보내기"
          confirmLabel="보내기"
          isSubmitting={isPending}
          onClose={() => setDialog(null)}
          onConfirm={handleSend}
        >
          <p className="mb-3 text-[13px] leading-5 text-sz-n-900">
            {pickedText}에 보냅니다. 보낸 뒤에는 고치거나 지울 수 없습니다.
          </p>
          <div className="[&>article]:mb-0">
            <CardFrame
              title={draft.title.trim()}
              right={null}
              lines={[draft.content.trim()]}
            >
              <ul className="mt-1.5 text-[12px] text-sz-n-600 empty:hidden">
                {files.map((file, index) => (
                  <li key={index}>{file.name}</li>
                ))}
              </ul>
            </CardFrame>
          </div>
        </ActionDialog>
      )}
      {dialog === "cancel" && (
        <ActionDialog
          title="쓰던 메시지 지우기"
          confirmLabel="지우기"
          isDanger
          onClose={() => setDialog(null)}
          onConfirm={onCancel}
        >
          지금까지 쓴 제목과 내용이 사라집니다.
        </ActionDialog>
      )}
    </>
  );
}

function RecipientGroup(props: {
  kind: "BRAND" | "INFLUENCER";
  recipients: Array<Recipient>;
  pickedIds: Array<string>;
  name: string;
  onReplace: (from: Array<string>, to: Array<string>) => void;
}) {
  const { kind, recipients, pickedIds, name, onReplace } = props;
  const ids = recipients.map((item) => item.id);
  const pickedCount = ids.filter((id) => pickedIds.includes(id)).length;
  const selling = recipients.filter((item) => item.isSelling);
  const shown = recipients.filter((item) => item.name.includes(name));
  const unit = kind === "BRAND" ? "곳" : "명";
  if (name && shown.length === 0) return null;

  return (
    <fieldset className="border-t border-sz-n-200 px-6 py-2 first:border-t-0">
      <legend className="sr-only">
        {kind === "BRAND" ? "브랜드" : "인플루언서"}
      </legend>
      {!name && (
        <div className="flex items-center justify-between gap-2">
          <label className={`${CHECK_ROW} font-semibold`}>
            <input
              type="checkbox"
              className={CHECK_CLASS}
              checked={ids.length > 0 && pickedCount === ids.length}
              ref={(node) => {
                if (node) {
                  node.indeterminate =
                    pickedCount > 0 && pickedCount < ids.length;
                }
              }}
              onChange={(event) =>
                onReplace(ids, event.target.checked ? ids : [])
              }
            />
            <span>
              {kind === "BRAND" ? "브랜드 전체" : "인플루언서 전체"}
              <span className="ml-1.5 font-normal tabular-nums text-sz-n-600">
                {ids.length.toLocaleString()}
              </span>
            </span>
          </label>
          {selling.length > 0 && (
            <button
              type="button"
              className={`${LINK_CLASS} text-[13px]`}
              onClick={() =>
                onReplace(
                  ids,
                  selling.map((item) => item.id)
                )
              }
            >
              공구 판매 중 {selling.length.toLocaleString()}
              {unit}만
            </button>
          )}
        </div>
      )}
      {shown.map((item) => (
        <label key={item.id} className={CHECK_ROW}>
          <input
            type="checkbox"
            className={CHECK_CLASS}
            checked={pickedIds.includes(item.id)}
            onChange={(event) =>
              onReplace([item.id], event.target.checked ? [item.id] : [])
            }
          />
          <span className="truncate">{item.name}</span>
          {item.isSelling && (
            <span className="ml-auto shrink-0 text-[12px] text-sz-n-600">
              공구 판매 중
            </span>
          )}
        </label>
      ))}
    </fieldset>
  );
}
