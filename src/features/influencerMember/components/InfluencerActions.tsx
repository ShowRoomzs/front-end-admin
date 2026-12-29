import type { InfluencerModalKind } from "@/features/influencerMember/components/InfluencerActionModals";
import type { AdminCreatorDetail } from "@/features/influencerMember/types";
import { creatorConditions } from "@/features/influencerMember/utils/view";
import { MemberActions } from "@/features/memberShared/components/panel/MemberSections";
import type { ReactNode } from "react";

/** 오른쪽 칸 맨 아래 — 탈퇴 승인 · 반려, 과세유형 확인, 정지 해제, (상세에서만) 이용 정지 */
export function InfluencerActions(props: {
  detail: AdminCreatorDetail;
  /** 탈퇴 신청이 없을 때의 결정 버튼(과세유형 [확인 완료]) */
  decision?: ReactNode;
  isFull?: boolean;
  onOpen: (kind: InfluencerModalKind) => void;
}) {
  const { detail, decision, isFull = false, onOpen } = props;
  const review = detail.rail.withdrawalReview;

  return (
    <MemberActions
      isFull={isFull}
      onSuspend={
        isFull && detail.status === "ACTIVE"
          ? () => onOpen("suspend")
          : undefined
      }
      onRelease={
        detail.status === "SUSPENDED" ? () => onOpen("release") : undefined
      }
      withdrawal={
        review
          ? {
              conditions: creatorConditions(review),
              onApprove: () => onOpen("approve"),
              onReject: () => onOpen("reject"),
            }
          : undefined
      }
      decision={decision}
    />
  );
}
