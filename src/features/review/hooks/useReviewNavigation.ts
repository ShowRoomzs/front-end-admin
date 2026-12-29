import type { ReviewStatus, ReviewTab } from "@/features/review/types";
import { useCallback, useMemo } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

const TABS: ReadonlyArray<string> = ["PENDING", "APPROVED", "REJECTED", "ALL"];

/**
 * 고른 신청 · 탭 · 검색어를 모두 주소에 둔다 — 링크를 보내면 같은 신청이 열리고, 뒤로 가기는 앞에 본 신청이다.
 */
export function useReviewNavigation(basePath: string) {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const statusParam = searchParams.get("status");
  const requestedTab =
    statusParam && TABS.includes(statusParam)
      ? (statusParam as ReviewTab)
      : null;
  const keyword = searchParams.get("keyword") ?? "";
  const selectedId = id ? Number(id) : null;

  /** 주소를 바꾼다. 넘기지 않은 값은 지금 주소의 값을 그대로 둔다 */
  const go = useCallback(
    (
      nextId: number | null,
      changes: Record<string, string>,
      options?: { replace?: boolean }
    ) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(changes)) {
        if (value) {
          next.set(key, value);
        } else {
          next.delete(key);
        }
      }
      navigate(
        {
          pathname: nextId === null ? basePath : `${basePath}/${nextId}`,
          search: next.toString(),
        },
        options
      );
    },
    [basePath, navigate, searchParams]
  );

  return useMemo(
    () => ({ selectedId, requestedTab, keyword, searchParams, go }),
    [go, keyword, requestedTab, searchParams, selectedId]
  );
}

/**
 * 켜 둘 탭. 신청을 열면 그 신청이 있는 탭이다 — 다른 사람이 이미 처리했거나 옛 링크로 들어와도 목록과 내용이 어긋나지 않는다.
 * 「전체」는 모든 신청이 들어 있어 그대로 둔다.
 */
export function resolveReviewTab(
  requestedTab: ReviewTab | null,
  detailStatus: ReviewStatus | undefined
): ReviewTab {
  if (requestedTab === "ALL") {
    return "ALL";
  }
  if (detailStatus) {
    // 취소한 요청은 「전체」에만 있다
    return detailStatus === "CANCELED" ? "ALL" : detailStatus;
  }
  return requestedTab ?? "PENDING";
}

/** 처리한 신청 바로 아래의 대기 신청. 맨 아래였으면 맨 위, 남은 신청이 없으면 null */
export function getNextPendingId(
  pendingIds: Array<number>,
  processedId: number
): number | null {
  const index = pendingIds.indexOf(processedId);
  const rest = pendingIds.filter((id) => id !== processedId);
  if (rest.length === 0) {
    return null;
  }
  return index >= 0 && index < rest.length ? rest[index] : rest[0];
}
