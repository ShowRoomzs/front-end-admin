import {
  CONSUMER_RELEASE_RESULT,
  CONSUMER_SUSPEND_BLOCKED,
  CONSUMER_SUSPEND_CONTINUED,
} from "@/features/consumer/constants/copy";
import {
  useConsumerDetailMutations,
  useConsumerReasonOptions,
} from "@/features/consumer/hooks/useConsumerDetail";
import type {
  ConsumerDetail,
  UserReleaseReason,
  UserSuspensionReason,
} from "@/features/consumer/types/consumerDetail";
import {
  MemberReleaseModal,
  MemberSuspendModal,
} from "@/features/memberShared/components/panel/MemberActionModals";
import {
  MEMBER_STALE_CODES,
  readMemberApiError,
} from "@/features/memberShared/utils/apiError";
import { suspensionPeriod } from "@/features/memberShared/utils/format";
import toast from "@/common/lib/toast";

export type ConsumerModalKind = "suspend" | "release";

const DONE_TEXT: Record<ConsumerModalKind, string> = {
  suspend: "계정 이용을 정지했습니다.",
  release: "이용 정지를 해제했습니다.",
};

/** 「누적 주문 14건 · 반품 · 교환 2건(14.3%) · 정지 이력 없음」 */
function suspendSummary({ judgement, recentOrders }: ConsumerDetail) {
  const { orderCount, claimOrderCount, claimRate, sanctions } = judgement;
  const claims = (claimOrderCount ?? 0).toLocaleString();
  return [
    `누적 주문 ${(orderCount ?? recentOrders.total).toLocaleString()}건`,
    `반품 · 교환 ${claims}건${claimOrderCount && claimRate !== null ? `(${claimRate}%)` : ""}`,
    sanctions.count > 0 ? `정지 이력 ${sanctions.count}번` : "정지 이력 없음",
  ].join(" · ");
}

/** 정지(상세에서만) · 정지 해제(목록 요약과 상세) 창 */
export function ConsumerActionModals(props: {
  detail: ConsumerDetail;
  modal: ConsumerModalKind | null;
  onClose: () => void;
  onDone?: () => void;
}) {
  const { detail, modal, onClose, onDone } = props;
  const { data: reasons } = useConsumerReasonOptions(modal !== null);
  const { suspend, release } = useConsumerDetailMutations(detail.userId);
  if (!modal) return null;

  const name = detail.nickname;
  const { sanction } = detail.statusCard;
  const callbacks = {
    onSuccess: () => {
      toast.success(`${name}의 ${DONE_TEXT[modal]}`);
      onClose();
      onDone?.();
    },
    // 다른 운영자가 먼저 처리했거나 그 사이 탈퇴한 건이면 창을 닫는다. 이유는 공용 알림이 띄우고 화면은 다시 읽는다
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
        summary={suspendSummary(detail)}
        reasons={reasons?.suspensionReasons ?? []}
        detailLabel="상세 사유"
        detailPlaceholder="운영팀만 봅니다. 소비자에게는 위의 사유만 보입니다."
        blocked={CONSUMER_SUSPEND_BLOCKED}
        continued={CONSUMER_SUSPEND_CONTINUED}
        appealDeadlineAt={reasons?.suspensionTerm.appealDeadlineAt}
        appealChannel="1:1 문의"
        onSubmit={(payload) =>
          suspend.mutate(
            {
              reason: payload.reason as UserSuspensionReason,
              reasonDetail: payload.reasonDetail ?? null,
              endsOn: payload.endsOn,
            },
            callbacks
          )
        }
      />
    );
  }

  return (
    <MemberReleaseModal
      name={name}
      isSubmitting={release.isPending}
      onClose={onClose}
      reasons={reasons?.releaseReasons ?? []}
      isReasonPicked={false}
      summary={
        sanction &&
        `사유 ${sanction.reasonLabel ?? "—"} · 기간 ${suspensionPeriod(sanction.suspendedAt, sanction.term)}`
      }
      result={CONSUMER_RELEASE_RESULT}
      onSubmit={(payload) =>
        release.mutate(
          { reason: payload.reason as UserReleaseReason },
          callbacks
        )
      }
    />
  );
}
