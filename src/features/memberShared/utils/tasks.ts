import type {
  MemberTask,
  MemberTasks,
} from "@/features/memberShared/components/panel/MemberTasks";
import { threadPath } from "@/features/memberShared/constants/params";
import type { AdminMemberTodo } from "@/features/memberShared/types";
import {
  CHANGE_REQUEST_PATH,
  claimPath,
  orderPath,
} from "@/features/memberShared/utils/related";

/** 서버 이름과 화면에 적는 이름이 다른 할 일 */
const TODO_LABELS: Record<string, string> = {
  SHIP_OVERDUE: "발송 기한 지남",
  PRODUCT_INQUIRY_UNANSWERED: "상품 문의 답변 대기",
  GROUP_BUY_APPEAL_REVIEW: "공구 의견 검토",
  POST_HIDDEN_FIX: "노출 중지된 일반 게시물 수정",
};

export const todoLabel = (todo: AdminMemberTodo) =>
  TODO_LABELS[todo.key] ?? todo.label;

const LIST_PATHS: Record<string, string> = {
  GROUP_BUYS: "/group-buy",
  POSTS: "/monitoring/posts",
  CONTRACTS: "/contract",
  CHANGE_REQUESTS: CHANGE_REQUEST_PATH,
  PRODUCTS: "/product/list",
  PRODUCT_INQUIRIES: "/support/product-inquiry",
  SETTLEMENTS: "/settlement/group-buy",
  ORDERS: "/order/list",
  CLAIMS: "/order/claim",
  INQUIRIES: "/support/inquiry",
  REFUNDS: "/order/refund",
};

/** 주소에 회원 번호를 붙여 거를 수 없는 목록 — 이름으로 찾는다 */
const NAME_SEARCH = ["GROUP_BUYS", "CONTRACTS", "CHANGE_REQUESTS", "PRODUCTS"];
const MEMBER_PARAMS = ["marketId", "creatorId", "userId", "showroomId"];

/** 한 건이면 그 건으로, 여러 건이면 이 회원의 것만 거른 목록으로 간다 */
function todoPath(todo: AdminMemberTodo, name: string): string | undefined {
  const { target, targetId, threadId, query } = todo;
  if (target === "THREAD") {
    return threadId === null ? undefined : threadPath(threadId);
  }
  // 「이 회원 상세」 — 탈퇴 승인처럼 회원 화면에서 처리하는 일
  const base = LIST_PATHS[target];
  if (!base) return undefined;
  if (targetId !== null) {
    if (target === "ORDERS") return orderPath(targetId);
    if (target === "CLAIMS") return claimPath(targetId);
    if (target === "POSTS" || target === "PRODUCTS") {
      return `${base}?sel=${targetId}`;
    }
    return `${base}/${targetId}`;
  }
  if (NAME_SEARCH.includes(target)) {
    return `${base}?keyword=${encodeURIComponent(name)}`;
  }
  const member = Object.entries(query).filter(([key]) =>
    MEMBER_PARAMS.includes(key)
  );
  return `${base}?${new URLSearchParams(member)}`;
}

/** 서버가 급한 순으로 준 할 일을 「처리할 일」과 회원(소비자는 브랜드)이 할 일로 나눈다 */
export function memberTasks(
  todos: Array<AdminMemberTodo>,
  name: string,
  labelOf: (todo: AdminMemberTodo) => string = todoLabel
): MemberTasks {
  const pick = (actor: AdminMemberTodo["actor"]): Array<MemberTask> =>
    todos
      .filter((todo) => todo.actor === actor)
      .map((todo) => ({
        key: todo.key,
        label: labelOf(todo),
        to: todoPath(todo, name),
        dueAt: todo.dueAt,
        count: todo.count,
      }));
  return { operator: pick("OPERATOR"), counterpart: pick("MEMBER") };
}

export function countTasks(tasks: MemberTasks): number {
  return [...tasks.operator, ...tasks.counterpart].reduce(
    (sum, task) => sum + task.count,
    0
  );
}
