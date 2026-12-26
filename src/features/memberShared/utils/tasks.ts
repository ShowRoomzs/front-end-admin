import type { MemberTasks } from "@/features/memberShared/components/panel/MemberTasks";

export function countTasks(tasks: MemberTasks): number {
  return [...tasks.operator, ...tasks.counterpart].reduce(
    (sum, task) => sum + task.count,
    0
  );
}
