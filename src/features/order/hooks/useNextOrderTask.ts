import { ORDER_LIST_PATH } from "@/features/order/constants/params";
import {
  useOrderTasks,
  useTaskOrders,
} from "@/features/order/hooks/useOrderTasks";
import { groupTasks, taskRowPath } from "@/features/order/utils/tasks";
import { getNextTaskId } from "@/common/utils/nextTask";
import { useNavigate } from "react-router-dom";

/** 처리한 뒤 다음 할 일을 연다 — 목록에 보이는 순서대로, 남은 일이 없으면 첫 화면 */
export function useNextOrderTask() {
  const navigate = useNavigate();
  const { data: tasks = [] } = useOrderTasks();
  const { data: orders } = useTaskOrders(tasks);
  const rows = groupTasks(tasks, orders);

  return (deliveryGroupId: number) => {
    const current = rows.find((row) =>
      row.tasks.some((task) => task.deliveryGroupId === deliveryGroupId)
    );
    const nextKey = getNextTaskId(
      rows.map((row) => row.key),
      current?.key ?? deliveryGroupId
    );
    const next = rows.find((row) => row.key === nextKey);
    navigate(next ? taskRowPath(next) : ORDER_LIST_PATH);
  };
}
