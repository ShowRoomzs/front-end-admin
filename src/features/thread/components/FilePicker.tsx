import { FOCUS_RING, PANEL_BTN } from "@/common/components/Panel/panelStyle";
import toast from "@/common/lib/toast";
import {
  FILE_CARD_CLASS,
  FileCard,
} from "@/features/thread/components/Attachments";
import {
  ALLOWED_EXTENSIONS,
  ATTACHMENT_COUNT_MAX,
  ATTACHMENT_TOTAL_SIZE_MAX,
} from "@/features/thread/constants/params";
import {
  getExtension,
  getFileIconLabel,
  getLocalAttachmentType,
} from "@/features/thread/utils/attachment";
import { formatBytes } from "@/features/thread/utils/format";
import { useRef } from "react";

/** [파일 첨부] — 형식 · 개수 · 용량을 넘는 파일은 넣지 않고 알린다(서버가 보낼 때 다시 본다) */
export function FileButton(props: {
  files: Array<File>;
  onChange: (files: Array<File>) => void;
}) {
  const { files, onChange } = props;
  const inputRef = useRef<HTMLInputElement>(null);

  const handlePick = (list: FileList | null) => {
    const picked = Array.from(list ?? []);
    if (picked.length === 0) return;
    const wrong = picked.filter(
      (file) => !ALLOWED_EXTENSIONS.includes(getExtension(file.name))
    );
    if (wrong.length > 0) {
      toast.error(
        `첨부할 수 없는 형식입니다: ${wrong.map((file) => file.name).join(", ")}`
      );
    }
    const next = [...files, ...picked.filter((file) => !wrong.includes(file))];
    const total = next.reduce((sum, file) => sum + file.size, 0);
    if (next.length > ATTACHMENT_COUNT_MAX) {
      toast.error(`파일은 ${ATTACHMENT_COUNT_MAX}개까지 첨부할 수 있습니다.`);
    } else if (total > ATTACHMENT_TOTAL_SIZE_MAX) {
      toast.error("파일은 모두 합쳐 500MB까지 첨부할 수 있습니다.");
    } else {
      onChange(next);
    }
  };

  return (
    <>
      <button
        type="button"
        className={PANEL_BTN}
        onClick={() => inputRef.current?.click()}
      >
        파일 첨부
      </button>
      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        aria-label="파일 첨부"
        accept={ALLOWED_EXTENSIONS.map((extension) => `.${extension}`).join(
          ","
        )}
        onChange={(event) => {
          handlePick(event.target.files);
          event.target.value = "";
        }}
      />
    </>
  );
}

/** 아직 보내지 않은 파일 — ✕로 뺀다 */
export function PickedFiles(props: {
  files: Array<File>;
  onChange: (files: Array<File>) => void;
}) {
  const { files, onChange } = props;
  if (files.length === 0) return null;
  return (
    <ul className="mt-2.5 flex max-h-[130px] flex-wrap gap-2 overflow-y-auto">
      {files.map((file, index) => (
        <li key={`${file.name}-${index}`} className={FILE_CARD_CLASS}>
          <FileCard
            name={file.name}
            meta={formatBytes(file.size)}
            icon={getFileIconLabel(
              getExtension(file.name),
              getLocalAttachmentType(file.name)
            )}
          />
          <button
            type="button"
            aria-label={`${file.name} 빼기`}
            className={`-mr-1.5 size-7 shrink-0 cursor-pointer rounded-[6px] text-[13px] text-sz-n-600 hover:bg-sz-n-100 ${FOCUS_RING}`}
            onClick={() => onChange(files.filter((item) => item !== file))}
          >
            ✕
          </button>
        </li>
      ))}
    </ul>
  );
}
