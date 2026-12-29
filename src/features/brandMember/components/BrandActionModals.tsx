import {
  BRAND_REJECT_RESULT,
  BRAND_RELEASE_RESULT,
  BRAND_SUSPEND_BLOCKED,
  BRAND_SUSPEND_CONTINUED,
} from "@/features/brandMember/constants/copy";
import {
  useBrandMemberActions,
  useGetBrandReasonOptions,
} from "@/features/brandMember/hooks/useBrandMember";
import type { AdminBrandDetail } from "@/features/brandMember/types";
import { brandConditions } from "@/features/brandMember/utils/view";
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
import { won } from "@/features/memberShared/utils/format";
import toast from "@/common/lib/toast";

export type BrandModalKind = "suspend" | "release" | "approve" | "reject";

const DONE_TEXT: Record<BrandModalKind, string> = {
  suspend: "계정 이용을 정지했습니다.",
  release: "이용 정지를 해제했습니다.",
  approve: "탈퇴를 승인했습니다.",
  reject: "탈퇴 신청을 반려했습니다.",
};

/** 브랜드 목록 요약과 상세가 함께 쓰는 처리 창 4종 */
export function BrandActionModals(props: {
  detail: AdminBrandDetail;
  modal: BrandModalKind | null;
  onClose: () => void;
  onDone?: (kind: BrandModalKind) => void;
}) {
  const { detail, modal, onClose, onDone } = props;
  const { data: reasons } = useGetBrandReasonOptions();
  const { suspend, release, approve, reject } = useBrandMemberActions(
    detail.marketId
  );
  if (!modal) return null;

  const { brandName, operations } = detail;
  const review = detail.rail.withdrawalReview;
  const callbacks = {
    onSuccess: () => {
      toast.success(`${brandName}의 ${DONE_TEXT[modal]}`);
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
        name={brandName}
        isSubmitting={suspend.isPending}
        onClose={onClose}
        reasons={reasons?.suspensionReasons ?? []}
        detailLabel="브랜드에 보일 상세 사유"
        blocked={BRAND_SUSPEND_BLOCKED}
        continued={BRAND_SUSPEND_CONTINUED}
        payoutLabel="브랜드 몫 지급"
        appealDeadlineAt={reasons?.suspensionTerm?.appealDeadlineAt}
        appealChannel="운영팀 채널"
        onSubmit={(payload) => suspend.mutate(payload, callbacks)}
      />
    );
  }

  if (modal === "release") {
    return (
      <MemberReleaseModal
        name={brandName}
        isSubmitting={release.isPending}
        onClose={onClose}
        reasons={reasons?.releaseReasons ?? []}
        result={
          operations.payoutHeld && operations.unsettledAmount > 0
            ? `${BRAND_RELEASE_RESULT} 보내지 않은 브랜드 몫 ${won(operations.unsettledAmount)}은 다음 영업일에 지급됩니다.`
            : BRAND_RELEASE_RESULT
        }
        onSubmit={(payload) => release.mutate(payload, callbacks)}
      />
    );
  }

  if (!review) return null;

  return modal === "approve" ? (
    <MemberApproveModal
      name={brandName}
      isSubmitting={approve.isPending}
      onClose={onClose}
      requestedAt={review.requestedAt}
      dueAt={review.dueAt}
      conditions={brandConditions(review)}
      warning={
        <>
          승인하면 계정이 바로 해지되고 <b>되돌릴 수 없습니다</b>. 담당자 정보와
          브랜드 프로필은 바로 파기하고, 사업자 · 정산 정보와 거래 기록은 5년
          동안 따로 보관합니다.
        </>
      }
      onSubmit={() => approve.mutate(review.requestId, callbacks)}
    />
  ) : (
    <MemberRejectModal
      name={brandName}
      isSubmitting={reject.isPending}
      onClose={onClose}
      reasons={reasons?.withdrawalRejectReasons ?? []}
      noteLabel="브랜드에 전달할 안내"
      result={BRAND_REJECT_RESULT}
      onSubmit={(payload) =>
        reject.mutate({ requestId: review.requestId, payload }, callbacks)
      }
    />
  );
}
