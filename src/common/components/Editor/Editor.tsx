import EditorToolbar from "@/common/components/Editor/EditorToolbar";
import "@/common/components/Editor/editor.css";
import toast from "@/common/lib/toast";
import { fileService, type FileType } from "@/common/services/fileService";
import {
  countImages,
  sanitizeNoticeHtml,
  toEditorHtml,
  toPastedHtml,
  toSafeLink,
} from "@/common/utils/noticeHtml";
import { Image } from "@tiptap/extension-image";
import {
  Table,
  TableCell,
  TableHeader,
  TableRow,
} from "@tiptap/extension-table";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRef, useState } from "react";

/** 사진 상한 — 장수는 서버가 다시 센다. 합계 용량은 서버가 아직 보지 않는다(AJ-35 ③) */
const IMAGE_MAX_COUNT = 3;
const IMAGE_MAX_TOTAL_BYTES = 10 * 1024 * 1024;

/**
 * 공지 본문 편집기(시안 09). 소비자 앱이 그리는 태그만 만들고, 보이는 모양이 곧 앱의 모양이다.
 *
 * 처음 값만 받는다 — 다른 글을 열거나 되돌릴 때는 `key`로 새로 그린다.
 * `onReady` · `onChange`가 주는 HTML은 저장해도 되는 HTML(`sanitizeNoticeHtml`)이다.
 */
export default function Editor(props: {
  initialHtml: string;
  imageUploadType: FileType;
  ariaLabel: string;
  onReady: (html: string) => void;
  onChange: (html: string) => void;
}) {
  const { initialHtml, imageUploadType, ariaLabel, onReady, onChange } = props;
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  /** 이번에 올린 사진의 용량 — 전에 올린 사진은 주소만 있어 알 수 없다 */
  const imageBytesRef = useRef(new Map<string, number>());

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        // 소비자 앱이 그리지 않는 것
        blockquote: false,
        code: false,
        codeBlock: false,
        link: {
          openOnClick: false,
          isAllowedUri: (url) => toSafeLink(url) !== null,
        },
      }),
      Image,
      Table,
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: toEditorHtml(initialHtml),
    // 도구 버튼의 켜짐과 표 버튼 줄이 커서를 따라가야 한다
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: { "aria-label": ariaLabel, class: "notice-body" },
      // 사진은 붙여 넣지 못한다. [사진] 버튼으로 올린다
      transformPastedHTML: toPastedHtml,
    },
    onCreate: ({ editor: instance }) =>
      onReady(sanitizeNoticeHtml(instance.getHTML())),
    onUpdate: ({ editor: instance }) =>
      onChange(sanitizeNoticeHtml(instance.getHTML())),
  });

  if (!editor) return null;

  const html = editor.getHTML();
  const imageCount = countImages(html);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("사진 파일만 넣을 수 있습니다.");
      return;
    }
    const usedBytes = Array.from(imageBytesRef.current)
      .filter(([url]) => editor.getHTML().includes(url))
      .reduce((sum, [, bytes]) => sum + bytes, 0);
    if (usedBytes + file.size > IMAGE_MAX_TOTAL_BYTES) {
      toast.error("사진은 합쳐서 10MB까지 넣을 수 있습니다.");
      return;
    }
    setIsUploading(true);
    try {
      const { imageUrl } = await toast.promise(
        fileService.upload(file, imageUploadType),
        { loading: "사진 1장을 올리고 있습니다." }
      );
      imageBytesRef.current.set(imageUrl, file.size);
      // 사진을 고른 채로 또 올려도 바뀌지 않고 뒤에 이어지게, 넣은 뒤 다음 줄로 간다
      editor
        .chain()
        .focus()
        .insertContentAt(editor.state.selection.to, [
          { type: "image", attrs: { src: imageUrl } },
          { type: "paragraph" },
        ])
        .run();
    } catch {
      // 실패 알림은 공용 알림이 띄운다
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[6px] border border-sz-n-300 bg-white focus-within:border-sz-accent-500">
      <EditorToolbar
        editor={editor}
        imageText={`사진 ${imageCount} / ${IMAGE_MAX_COUNT}`}
        isImageDisabled={isUploading || imageCount >= IMAGE_MAX_COUNT}
        onImageUpload={() => fileInputRef.current?.click()}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        aria-label="본문 사진"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void handleFile(file);
        }}
      />
      <EditorContent
        editor={editor}
        className="flex min-h-0 flex-1 cursor-text flex-col overflow-y-auto"
      />
    </div>
  );
}
