import type { FileType } from "@/common/services/fileService";

export const NOTICE_URL_DEFAULTS = { keyword: "", page: 1, size: 20 };

export const TITLE_MAX_LENGTH = 100;

export const NOTICE_KEYS = {
  LIST: ["notices"] as const,
  DETAIL: ["notice-detail"] as const,
};

/** 임시값 — 서버에 공지 사진 종류가 생기면 여기만 바꾼다(AJ-6) */
export const NOTICE_IMAGE_UPLOAD_TYPE: FileType = "CATEGORY";
