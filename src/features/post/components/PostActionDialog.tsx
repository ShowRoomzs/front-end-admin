import {
  ActionDialog,
  DialogLabel,
  DialogSelect,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import toast from "@/common/lib/toast";
import { HIDE_REASON_OPTIONS } from "@/features/groupBuy/constants/params";
import { adminGroupBuyService } from "@/features/groupBuy/services/adminGroupBuyService";
import { NOTE_MAX_LENGTH } from "@/features/post/constants/params";
import {
  usePostAction,
  useSuspensionCodes,
} from "@/features/post/hooks/usePostQueries";
import { adminPostService } from "@/features/post/services/adminPostService";
import type { AdminPostDetail } from "@/features/post/types";
import { notifyPostError } from "@/features/post/utils/postError";
import { countReasons, formatClause } from "@/features/post/utils/postText";
import dayjs from "dayjs";
import { useState } from "react";

export type PostActionKind = "suspend" | "closeReports" | "approve" | "reject";

interface DialogProps {
  post: AdminPostDetail;
  onClose: () => void;
  /** 처리했거나 이미 처리된 게시물 */
  onDone: () => void;
}

/** 시안 `.modal-b` 본문 */
const TEXT = "break-keep text-[12px] leading-[1.7] text-sz-n-700";
/** 시안 `.nt` — 칸 아래 알림 글 */
const NOTE = "mt-1.5 break-keep text-[12px] leading-[18px] text-sz-n-600";

function useSubmit(onDone: () => void) {
  const { mutate, isPending } = usePostAction();
  const submit = (run: () => Promise<void>, success: string, failure: string) =>
    mutate(run, {
      onSuccess: () => {
        toast.success(success);
        onDone();
      },
      onError: (error) => {
        if (notifyPostError(error, failure)) onDone();
      },
    });
  return { submit, isPending };
}

export default function PostActionDialog(
  props: DialogProps & { kind: PostActionKind }
) {
  const { kind, ...rest } = props;
  if (kind === "suspend") return <SuspendDialog {...rest} />;
  if (kind === "closeReports") return <CloseReportsDialog {...rest} />;
  return <AppealDialog {...rest} isApprove={kind === "approve"} />;
}

/** 시안 A3 · A5-b — 사유 · 운영정책 · 인플루언서에게 보낼 설명 */
function SuspendDialog(props: DialogProps) {
  const { post, onClose, onDone } = props;
  const { groupBuy } = post;
  const isGroupBuy = groupBuy !== null;
  const { reasons, clauses } = useSuspensionCodes(!isGroupBuy);
  const [picked, setPicked] = useState<{ reason?: string; clause?: string }>(
    {}
  );
  const [detail, setDetail] = useState("");
  const { submit, isPending } = useSubmit(onDone);

  // 가장 많이 신고된 사유와 그에 맞는 조항을 미리 고른다
  const pending = (post.reports?.items ?? []).filter(
    (report) => report.status === "PENDING"
  );
  const topLabel = countReasons(pending)[0]?.label;
  const topReason = reasons.find((item) => item.label === topLabel);
  const reason = picked.reason ?? (isGroupBuy ? "" : (topReason?.code ?? ""));
  const reasonItem = reasons.find((item) => item.code === reason);
  const suggested = clauses.find((item) =>
    item.suggestedFor.some((code) => code === reason)
  );
  const clause = picked.clause ?? suggested?.code ?? "";
  const clauseItem = clauses.find((item) => item.code === clause);

  const isDetailRequired = isGroupBuy || (reasonItem?.detailRequired ?? false);
  const canConfirm =
    reason !== "" &&
    (isGroupBuy || clauseItem !== undefined) &&
    (!isDetailRequired || detail.trim() !== "");
  const deadline = dayjs()
    .add(post.policy?.appealDeadlineDays ?? 0, "day")
    .format("MM.DD");

  const handleConfirm = () =>
    submit(
      async () => {
        if (groupBuy) {
          const hideReason = HIDE_REASON_OPTIONS.find(
            (item) => item.code === reason
          );
          if (!hideReason) return;
          await adminGroupBuyService.hidePost(groupBuy.groupBuyId, {
            reasonCode: hideReason.code,
            detail: detail.trim(),
            observedRevisionNo: groupBuy.latestRevisionNo,
          });
          return;
        }
        if (!reasonItem || !clauseItem) return;
        await adminPostService.suspend(post.postId, {
          reasonCode: reasonItem.code,
          reasonDetail: detail.trim() || undefined,
          policyClause: clauseItem.code,
        });
      },
      "노출을 중지했습니다.",
      "노출을 중지하지 못했습니다."
    );

  return (
    <ActionDialog
      title="노출 중지"
      confirmLabel="노출 중지"
      isDanger
      canConfirm={canConfirm}
      isSubmitting={isPending}
      onClose={onClose}
      onConfirm={handleConfirm}
    >
      <div className="-mt-4">
        <DialogLabel htmlFor="post-reason" required>
          사유
        </DialogLabel>
        <DialogSelect
          id="post-reason"
          value={reason}
          // 사유를 바꾸면 조항도 그 사유에 맞는 것으로 다시 고른다
          onChange={(event) => setPicked({ reason: event.target.value })}
        >
          <option value="">선택</option>
          {(isGroupBuy ? HIDE_REASON_OPTIONS : reasons).map((item) => (
            <option key={item.code} value={item.code}>
              {item.label}
            </option>
          ))}
        </DialogSelect>
      </div>
      {!isGroupBuy && (
        <>
          <DialogLabel htmlFor="post-clause" required>
            운영정책
          </DialogLabel>
          <DialogSelect
            id="post-clause"
            value={clause}
            onChange={(event) =>
              setPicked({ reason, clause: event.target.value })
            }
          >
            <option value="">선택</option>
            {clauses.map((item) => (
              <option key={item.code} value={item.code}>
                {formatClause(item.label)}
              </option>
            ))}
          </DialogSelect>
        </>
      )}
      <DialogLabel
        htmlFor="post-detail"
        required={isDetailRequired}
        counter={detail ? `${detail.length} / ${NOTE_MAX_LENGTH}` : undefined}
      >
        인플루언서에게 보낼 설명
      </DialogLabel>
      <DialogTextarea
        id="post-detail"
        value={detail}
        maxLength={NOTE_MAX_LENGTH}
        onChange={setDetail}
      />
      <p className={NOTE}>
        {isGroupBuy
          ? "소비자 앱에서 바로 사라져 새 주문이 들어오지 않습니다. 이미 들어온 주문은 그대로 배송합니다. 인플루언서가 고치면 공구 관리의 처리할 일에 올라옵니다."
          : `소비자 앱에서 바로 사라집니다. ${
              post.policy
                ? `인플루언서가 ${deadline}까지 이의를 신청하지 않으면 삭제됩니다.`
                : "인플루언서가 기한까지 이의를 신청하지 않으면 삭제됩니다."
            }`}
      </p>
    </ActionDialog>
  );
}

/** 시안 A4 */
function CloseReportsDialog(props: DialogProps) {
  const { post, onClose, onDone } = props;
  const { submit, isPending } = useSubmit(onDone);
  return (
    <ActionDialog
      title="신고 종료"
      confirmLabel="신고 종료"
      isSubmitting={isPending}
      onClose={onClose}
      onConfirm={() =>
        submit(
          () => adminPostService.closeReports(post.postId),
          "신고를 종료했습니다.",
          "신고를 종료하지 못했습니다."
        )
      }
    >
      <p className={TEXT}>
        게시물은 그대로 두고 신고{" "}
        {(post.reports?.pendingCount ?? 0).toLocaleString()}건을 닫습니다.
        신고한 소비자에게 검토가 완료됐다고 알립니다.
      </p>
    </ActionDialog>
  );
}

/** 시안 B2 · B3 — 이의 신청 승인 · 반려 */
function AppealDialog(props: DialogProps & { isApprove: boolean }) {
  const { post, isApprove, onClose, onDone } = props;
  const [comment, setComment] = useState("");
  const { submit, isPending } = useSubmit(onDone);
  const appealId = post.appeal?.appealId;
  const text = comment.trim();

  const handleConfirm = () => {
    if (appealId === undefined) return;
    if (isApprove) {
      submit(
        () => adminPostService.approveAppeal(appealId, text || undefined),
        "이의 신청을 승인했습니다.",
        "승인하지 못했습니다."
      );
      return;
    }
    submit(
      () => adminPostService.rejectAppeal(appealId, text),
      "이의 신청을 반려했습니다.",
      "반려하지 못했습니다."
    );
  };

  return (
    <ActionDialog
      title={isApprove ? "승인" : "반려"}
      confirmLabel={isApprove ? "승인" : "반려"}
      canConfirm={isApprove || text !== ""}
      isSubmitting={isPending}
      onClose={onClose}
      onConfirm={handleConfirm}
    >
      {isApprove && <p className={TEXT}>게시물이 소비자 앱에 다시 보입니다.</p>}
      <div className={isApprove ? undefined : "-mt-4"}>
        <DialogLabel
          htmlFor="appeal-comment"
          required={!isApprove}
          counter={
            comment ? `${comment.length} / ${NOTE_MAX_LENGTH}` : undefined
          }
        >
          {isApprove ? "인플루언서에게 보낼 설명" : "반려 사유"}
        </DialogLabel>
        <DialogTextarea
          id="appeal-comment"
          value={comment}
          maxLength={NOTE_MAX_LENGTH}
          onChange={setComment}
        />
        {!isApprove && (
          <p className={NOTE}>
            게시물이 삭제되고 되돌릴 수 없습니다. 반려 사유는 인플루언서에게
            그대로 보냅니다.
          </p>
        )}
      </div>
    </ActionDialog>
  );
}
