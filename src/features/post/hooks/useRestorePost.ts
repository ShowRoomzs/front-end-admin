import toast from "@/common/lib/toast";
import { usePostAction } from "@/features/post/hooks/usePostQueries";
import { adminPostService } from "@/features/post/services/adminPostService";
import { notifyPostError } from "@/features/post/utils/postError";

/** 다시 노출 — 창 없이 바로. 같은 게시물에 머문다 */
export function useRestorePost(postId: number) {
  const { mutate, isPending } = usePostAction();
  const run = () =>
    mutate(() => adminPostService.cancelSuspension(postId), {
      onSuccess: () => toast.success("게시물을 다시 노출했습니다."),
      onError: (error) => notifyPostError(error, "다시 노출하지 못했습니다."),
    });
  return { run, isPending };
}
