import type { BrandModalKind } from "@/features/brandMember/components/BrandActionModals";
import type { AdminBrandDetail } from "@/features/brandMember/types";
import { brandConditions } from "@/features/brandMember/utils/view";
import { MemberActions } from "@/features/memberShared/components/panel/MemberSections";

/** 오른쪽 칸 맨 아래 — 탈퇴 승인 · 반려, 정지 해제, (상세에서만) 이용 정지 */
export function BrandActions(props: {
  detail: AdminBrandDetail;
  isFull?: boolean;
  onOpen: (kind: BrandModalKind) => void;
}) {
  const { detail, isFull = false, onOpen } = props;
  const { currentStatus, withdrawalReview: review } = detail.rail;
  const { actions } = currentStatus;

  return (
    <MemberActions
      isFull={isFull}
      onSuspend={
        isFull && actions.canSuspend ? () => onOpen("suspend") : undefined
      }
      onRelease={actions.canRelease ? () => onOpen("release") : undefined}
      withdrawal={
        review
          ? {
              conditions: brandConditions(review),
              isLocked: !actions.canReviewWithdrawal,
              onApprove: () => onOpen("approve"),
              onReject: () => onOpen("reject"),
            }
          : undefined
      }
    />
  );
}
