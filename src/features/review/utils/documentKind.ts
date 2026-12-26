import type { ReviewDocument } from "@/features/review/types";

export function getExtension(document: ReviewDocument): string {
  if (document.extension) {
    return document.extension.toLowerCase();
  }
  const path = document.url.split(/[?#]/)[0];
  const name = path.slice(path.lastIndexOf("/") + 1);
  return name.includes(".")
    ? name.slice(name.lastIndexOf(".") + 1).toLowerCase()
    : "";
}

export function isPdf(document: ReviewDocument): boolean {
  return getExtension(document) === "pdf";
}
