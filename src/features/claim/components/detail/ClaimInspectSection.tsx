import {
  DialogHint,
  DialogLabel,
  DialogSelect,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import { PanelSection } from "@/common/components/Panel/PanelSide";
import { FOCUS_RING, PANEL_BTN_SM } from "@/common/components/Panel/panelStyle";
import { ChoiceButtons } from "@/features/claim/components/detail/ChoiceButtons";
import {
  CLAIM_REJECT_REASONS,
  IS_OPERATOR_REJECT_OPEN,
  REJECT_PHOTO_MAX,
  REJECT_PHOTO_MAX_BYTES,
} from "@/features/claim/constants/params";
import type { ClaimRejectReason, InspectDraft } from "@/features/claim/types";
import { useEffect, useMemo, useRef, useState } from "react";

const MESSAGE_MAX = 500;

/** 고른 사진 — 눌러서 뺀다 */
function PhotoThumbs(props: {
  photos: Array<File>;
  onRemove: (index: number) => void;
}) {
  const { photos, onRemove } = props;
  const urls = useMemo(
    () => photos.map((photo) => URL.createObjectURL(photo)),
    [photos]
  );
  useEffect(
    () => () => urls.forEach((url) => URL.revokeObjectURL(url)),
    [urls]
  );
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {urls.map((url, index) => (
        <li key={url} className="relative">
          <img
            src={url}
            alt={`증빙 사진 ${index + 1}`}
            className="size-16 rounded-[6px] border border-sz-n-200 object-cover"
          />
          <button
            type="button"
            aria-label={`증빙 사진 ${index + 1} 빼기`}
            onClick={() => onRemove(index)}
            className={`absolute -right-1.5 -top-1.5 grid size-5 cursor-pointer place-items-center rounded-full border border-sz-n-300 bg-white text-[11px] text-sz-n-700 ${FOCUS_RING}`}
          >
            ×
          </button>
        </li>
      ))}
    </ul>
  );
}

/** 탈퇴한 브랜드 대신 하는 검수 — 칸은 파트너센터의 검수 반려와 같다(시안 06b B5 · B5-b) */
export function ClaimInspectSection(props: {
  draft: InspectDraft;
  onChange: (draft: InspectDraft) => void;
  /** 브랜드가 입고를 확인하기 전에는 서버가 판정을 받지 않는다 */
  isBlocked: boolean;
}) {
  const { draft, onChange, isBlocked } = props;
  const inputRef = useRef<HTMLInputElement>(null);
  const [photoError, setPhotoError] = useState("");
  const set = (patch: Partial<InspectDraft>) =>
    onChange({ ...draft, ...patch });

  const handlePick = (list: FileList | null) => {
    const picked = Array.from(list ?? []);
    if (picked.length === 0) return;
    const isWrong = picked.some(
      (file) => !["image/png", "image/jpeg"].includes(file.type)
    );
    if (isWrong) {
      setPhotoError("PNG · JPG 사진만 올릴 수 있습니다");
    } else if (picked.some((file) => file.size > REJECT_PHOTO_MAX_BYTES)) {
      setPhotoError("한 장에 10MB까지 올릴 수 있습니다");
    } else if (draft.photos.length + picked.length > REJECT_PHOTO_MAX) {
      setPhotoError(`사진은 ${REJECT_PHOTO_MAX}장까지 올릴 수 있습니다`);
    } else {
      setPhotoError("");
      set({ photos: [...draft.photos, ...picked] });
    }
  };

  return (
    <PanelSection title="검수">
      <ChoiceButtons
        value={draft.result}
        options={[
          { value: "PASS", label: "통과" },
          {
            value: "REJECT",
            label: "반려",
            isPending: !IS_OPERATOR_REJECT_OPEN,
          },
        ]}
        disabled={isBlocked}
        onChange={(result) => set({ result })}
      />
      {isBlocked && (
        <DialogHint>
          브랜드가 입고를 확인하지 않아 아직 판정할 수 없습니다
        </DialogHint>
      )}
      {draft.result === "REJECT" && (
        <>
          <DialogLabel htmlFor="inspect-reason" required>
            반려 사유
          </DialogLabel>
          <DialogSelect
            id="inspect-reason"
            value={draft.reasonCode}
            onChange={(event) =>
              set({ reasonCode: event.target.value as ClaimRejectReason })
            }
          >
            <option value="" disabled>
              사유 선택
            </option>
            {CLAIM_REJECT_REASONS.map((reason) => (
              <option key={reason.value} value={reason.value}>
                {reason.label}
              </option>
            ))}
          </DialogSelect>
          <DialogLabel htmlFor="inspect-photo" required>
            증빙 사진
          </DialogLabel>
          <div className="flex items-center gap-2.5 text-[12px] text-sz-n-600">
            <button
              type="button"
              className={PANEL_BTN_SM}
              onClick={() => inputRef.current?.click()}
            >
              파일 선택
            </button>
            PNG · JPG · 10MB 이하 · 최대 {REJECT_PHOTO_MAX}장
            <input
              ref={inputRef}
              id="inspect-photo"
              type="file"
              multiple
              accept="image/png,image/jpeg"
              className="hidden"
              onChange={(event) => {
                handlePick(event.target.files);
                event.target.value = "";
              }}
            />
          </div>
          {photoError && <DialogHint isInvalid>{photoError}</DialogHint>}
          {draft.photos.length > 0 && (
            <PhotoThumbs
              photos={draft.photos}
              onRemove={(index) =>
                set({ photos: draft.photos.filter((_, i) => i !== index) })
              }
            />
          )}
          <DialogLabel htmlFor="inspect-message" required>
            소비자에게 보낼 글
          </DialogLabel>
          <DialogTextarea
            id="inspect-message"
            value={draft.message}
            onChange={(message) => set({ message })}
            maxLength={MESSAGE_MAX}
          />
        </>
      )}
    </PanelSection>
  );
}
