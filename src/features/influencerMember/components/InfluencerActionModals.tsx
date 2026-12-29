import { INFLUENCER_APPROVE_WARNING } from "@/features/memberShared/constants/withdrawalCopy";
import { CashReceiptNotice } from "@/features/influencerMember/components/CashReceipt";
import {
  INFLUENCER_REJECT_RESULT,
  INFLUENCER_RELEASE_RESULT,
  INFLUENCER_SUSPEND_BLOCKED,
  INFLUENCER_SUSPEND_CONTINUED,
} from "@/features/influencerMember/constants/copy";
import {
  useGetInfluencerReasonOptions,
  useInfluencerMemberActions,
} from "@/features/influencerMember/hooks/useInfluencerMember";
import type { AdminCreatorDetail } from "@/features/influencerMember/types";
import {
  creatorConditions,
  creatorName,
} from "@/features/influencerMember/utils/view";
import {
  MemberApproveModal,
  MemberRejectModal,
  MemberReleaseModal,
  MemberSuspendModal,
} from "@/features/memberShared/components/panel/MemberActionModals";
import {
  MEMBER_STALE_CODES,
  readMemberApiError,
} from "@/features/memberShared/utils/apiError";
import toast from "@/common/lib/toast";

export type InfluencerModalKind = "suspend" | "release" | "approve" | "reject";

const DONE_TEXT: Record<InfluencerModalKind, string> = {
  suspend: "계정 이용을 정지했습니다.",
  release: "이용 정지를 해제했습니다.",
  approve: "탈퇴를 승인했습니다.",
  reject: "탈퇴 신청을 반려했습니다.",
};

/** 인플루언서 목록 요약과 상세가 함께 쓰는 처리 창 4종 */
export function InfluencerActionModals(props: {
  detail: AdminCreatorDetail;
  modal: InfluencerModalKind | null;
  onClose: () => void;
  onDone?: (kind: InfluencerModalKind) => void;
}) {
  const { detail, modal, onClose, onDone } = props;
  const { data: reasons } = useGetInfluencerReasonOptions();
  const { suspend, release, approve, reject } = useInfluencerMemberActions(
    detail.creatorId
  );
  if (!modal) return null;

  const name = creatorName(detail);
  const review = detail.rail.withdrawalReview;
  const callbacks = {
    onSuccess: () => {
      toast.success(`${name}의 ${DONE_TEXT[modal]}`);
      onClose();
      onDone?.(modal);
    },
    // 다른 운영자가 먼저 처리한 건이면 창을 닫는다. 이유는 공용 알림이 띄우고 화면은 다시 읽는다
    onError: (error: unknown) => {
      const { code } = readMemberApiError(error);
      if (code && MEMBER_STALE_CODES.includes(code)) onClose();
    },
  };

  if (modal === "suspend") {
    return (
      <MemberSuspendModal
        name={name}
        isSubmitting={suspend.isPending}
        onClose={onClose}
        reasons={reasons?.suspensionReasons ?? []}
        detailLabel="인플루언서에게 보일 상세 사유"
        blocked={INFLUENCER_SUSPEND_BLOCKED}
        continued={INFLUENCER_SUSPEND_CONTINUED}
        payoutLabel="리워드 지급"
        appealDeadlineAt={reasons?.suspensionTerm?.appealDeadlineAt}
        appealChannel="운영팀 채널"
        onSubmit={(payload) => suspend.mutate(payload, callbacks)}
      />
    );
  }

  if (modal === "release") {
    return (
      <MemberReleaseModal
        name={name}
        isSubmitting={release.isPending}
        onClose={onClose}
        reasons={reasons?.releaseReasons ?? []}
        result={INFLUENCER_RELEASE_RESULT}
        onSubmit={(payload) => release.mutate(payload, callbacks)}
      />
    );
  }

  if (!review) return null;

  return modal === "approve" ? (
    <MemberApproveModal
      name={name}
      isSubmitting={approve.isPending}
      onClose={onClose}
      requestedAt={review.requestedAt}
      dueAt={review.dueDate}
      conditions={creatorConditions(review)}
      notice={
        review.pendingCashReceipt && (
          <CashReceiptNotice receipt={review.pendingCashReceipt} />
        )
      }
      warning={INFLUENCER_APPROVE_WARNING}
      onSubmit={() => approve.mutate(review.requestId, callbacks)}
    />
  ) : (
    <MemberRejectModal
      name={name}
      isSubmitting={reject.isPending}
      onClose={onClose}
      reasons={reasons?.withdrawalRejectReasons ?? []}
      noteLabel="인플루언서에게 전달할 안내"
      result={INFLUENCER_REJECT_RESULT}
      onSubmit={(payload) =>
        reject.mutate({ requestId: review.requestId, payload }, callbacks)
      }
    />
  );
}
