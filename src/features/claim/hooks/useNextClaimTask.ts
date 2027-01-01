import { getNextTaskId } from "@/common/utils/nextTask";
import {
  CLAIM_LIST_PATH,
  claimDetailPath,
} from "@/features/claim/constants/params";
import { useClaimTasks } from "@/features/claim/hooks/useClaimTasks";
import { useNavigate } from "react-router-dom";

/** 처리한 뒤 다음 할 일을 연다 — 남은 일이 없으면 처리할 일 목록으로 */
export function useNextClaimTask() {
  const navigate = useNavigate();
  const { data: tasks = [] } = useClaimTasks();
  return (claimId: number) => {
    const next = getNextTaskId(
      tasks.map((task) => task.claimId),
      claimId
    );
    navigate(next === null ? CLAIM_LIST_PATH : claimDetailPath(next));
  };
}
