import type { FileType } from "@/common/services/fileService";

export const NOTICE_URL_DEFAULTS = { keyword: "", page: 1, size: 20 };

export const TITLE_MAX_LENGTH = 100;

export const NOTICE_KEYS = {
  LIST: ["notices"] as const,
  SEARCH: ["notices-search"] as const,
  DETAIL: ["notice-detail"] as const,
};

export const NOTICE_IMAGE_UPLOAD_TYPE: FileType = "NOTICE";
