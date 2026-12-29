import type { ReactNode } from "react";

/** 시안 `.fl` — 파일 이름 두 줄과 오른쪽 28px 버튼 */
export default function FileRow(props: {
  label: string;
  /** 파일 이름 · 「아직 올리지 않음」 */
  fileName: string;
  children?: ReactNode;
}) {
  const { label, fileName, children } = props;
  return (
    <div className="flex items-center gap-2.5 py-1.5 text-[13px] leading-5 text-sz-n-900">
      <div className="min-w-0 flex-1">
        {label}
        <span
          title={fileName}
          className="block truncate text-[12px] text-sz-n-600"
        >
          {fileName}
        </span>
      </div>
      {children}
    </div>
  );
}
