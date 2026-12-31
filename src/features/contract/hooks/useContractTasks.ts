import { useBusinessHolidays } from "@/common/hooks/useDue";
import { CONTRACT_SERVER_MAX_SIZE } from "@/features/contract/constants/params";
import { ADMIN_CONTRACT_QUERY_KEYS } from "@/features/contract/constants/queryKeys";
import { useGetAdminContractSummary } from "@/features/contract/hooks/useAdminContractQueries";
import { adminContractService } from "@/features/contract/services/adminContractService";
import type {
  AdminContractDetail,
  AdminContractListItem,
  AdminContractListParams,
  AdminContractQueue,
  AdminContractSummary,
} from "@/features/contract/types";
import {
  TASK_QUEUES,
  taskDue,
  type TaskDue,
  type TaskQueue,
} from "@/features/contract/utils/view";
import { useQueries } from "@tanstack/react-query";
import { useMemo } from "react";

/** 모두 받아 기한순으로 다시 세우는 목록이라 쪽을 이어 받는다. 이보다 많으면 앞의 250건만 본다 */
const MAX_PAGES = 5;
const DETAIL_STALE_MS = 60_000;

type ListQuery = Pick<AdminContractListParams, "tab" | "queue" | "sort">;

async function fetchAll(query: ListQuery, keyword: string) {
  const load = (page: number) =>
    adminContractService.getList({
      ...query,
      keyword,
      page,
      size: CONTRACT_SERVER_MAX_SIZE,
    });
  const first = await load(1);
  const lastPage = Math.min(first.pageInfo.totalPages, MAX_PAGES);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, lastPage - 1) }, (_, i) => load(i + 2))
  );
  return [first, ...rest].flatMap((page) => page.content);
}

export const allContractsQuery = (query: ListQuery, keyword: string) => ({
  queryKey: [ADMIN_CONTRACT_QUERY_KEYS.LIST, "all", query, keyword],
  queryFn: () => fetchAll(query, keyword),
});

/** 서명 수 · 문서 수 · 서명 기한은 목록에 없어 보이는 줄만 상세를 받아 채운다(AG-19 · 23) */
export function useContractDetails(ids: Array<number>) {
  return useQueries({
    queries: [...new Set(ids)].map((id) => ({
      queryKey: [ADMIN_CONTRACT_QUERY_KEYS.DETAIL, id],
      queryFn: () => adminContractService.getDetail(id),
      staleTime: DETAIL_STALE_MS,
    })),
    combine: toDetailMap,
  });
}

function toDetailMap(results: Array<{ data?: AdminContractDetail }>) {
  return new Map(
    results.flatMap(({ data }) =>
      data ? [[data.contract.contractId, data] as const] : []
    )
  );
}

export interface ContractTaskRow {
  /** 한 계약이 두 가지 일을 함께 가질 수 있어 계약 번호와 일을 합친다 */
  key: number;
  queue: TaskQueue;
  label: string;
  item: AdminContractListItem;
  due: TaskDue | null;
}

/** 서명 확인 큐의 이름이 서버마다 다르다 — 요약이 세어 주는 이름을 쓴다. 모르는 이름을 보내면 400이다 */
const serverQueue = (
  queue: TaskQueue,
  counts: AdminContractSummary["queues"]
): AdminContractQueue =>
  queue === "SIGNATURE" && counts.SIGNATURE === undefined ? "EXPIRY" : queue;

/** 처리할 일 — 서버의 네 가지 큐를 합쳐 기한이 가까운 순으로 */
export function useContractTasks(keyword: string) {
  const holidays = useBusinessHolidays();
  const summary = useGetAdminContractSummary();
  const counts = summary.data?.queues;
  const queues = useQueries({
    queries: TASK_QUEUES.map(({ queue }) => ({
      ...allContractsQuery(
        {
          tab: "ALL",
          queue: serverQueue(queue, counts ?? {}),
          sort: "START_AT_ASC",
        },
        keyword
      ),
      enabled: counts !== undefined,
    })),
  });

  const items = TASK_QUEUES.flatMap(({ queue, label }, index) =>
    (queues[index].data ?? []).map((item) => ({
      key: item.contractId * TASK_QUEUES.length + index,
      queue,
      label,
      item,
    }))
  );
  // 이 둘은 기한이 상세에만 있어 순서를 정하려면 먼저 받아야 한다
  const details = useContractDetails(
    items
      .filter(({ queue }) => queue === "SIGNATURE" || queue === "TERMINATION")
      .map(({ item }) => item.contractId)
  );

  const rows: Array<ContractTaskRow> = items.map((row) => ({
    ...row,
    due: taskDue(
      row.queue,
      row.item,
      details.get(row.item.contractId),
      holidays
    ),
  }));
  // 기한이 없는 일(이용 정지로 멈춤)은 맨 아래
  rows.sort(
    (a, b) =>
      (a.due?.date.valueOf() ?? Infinity) - (b.due?.date.valueOf() ?? Infinity)
  );

  return {
    rows,
    isSuccess: queues.every((query) => query.isSuccess),
    isError:
      (summary.isError && !counts) || queues.some((query) => query.isError),
    refetch: () => {
      if (counts) queues.forEach((query) => query.refetch());
      else summary.refetch();
    },
  };
}

const SIGNING_QUERY: ListQuery = {
  tab: "SIGNING",
  queue: "",
  sort: "START_AT_ASC",
};
const REJECTED_QUERY: ListQuery = {
  tab: "ALL",
  queue: "",
  sort: "CREATED_DESC",
};

/**
 * 기다리는 중 — 서명을 기다리는 계약과 브랜드가 고치는 중인 반려 계약.
 * 반려만 모아 주는 목록이 서버에 없어(AG-23) 전체 목록의 최근 계약에서 골라낸다.
 */
export function useWaitingContracts(
  keyword: string,
  taskRows: Array<ContractTaskRow>
) {
  const [signing, recent] = useQueries({
    queries: [
      allContractsQuery(SIGNING_QUERY, keyword),
      allContractsQuery(REJECTED_QUERY, keyword),
    ],
  });
  const rows = useMemo(() => {
    const now = new Date().toISOString();
    const taskIds = new Set(taskRows.map((row) => row.item.contractId));
    return [
      ...(signing.data ?? []).filter((item) => !taskIds.has(item.contractId)),
      ...(recent.data ?? []).filter(
        (item) =>
          item.status === "REVIEW_REJECTED" &&
          // 공구 시작일이 지난 반려 계약은 검색해야 나온다
          (!!keyword || !item.startAt || item.startAt > now)
      ),
    ];
  }, [keyword, recent.data, signing.data, taskRows]);

  return {
    rows,
    isSuccess: signing.isSuccess && recent.isSuccess,
    isError: signing.isError || recent.isError,
    refetch: () => {
      signing.refetch();
      recent.refetch();
    },
  };
}
