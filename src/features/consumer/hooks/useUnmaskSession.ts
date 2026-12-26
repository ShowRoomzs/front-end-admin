import { UNMASK_SESSION_FALLBACK_SECONDS } from "@/features/consumer/constants/detail";
import { CONSUMER_DETAIL_QUERY_KEY } from "@/features/consumer/constants/queryKey";
import { useConsumerDetailMutations } from "@/features/consumer/hooks/useConsumerDetail";
import { consumerDetailService } from "@/features/consumer/services/consumerDetailService";
import type {
  ConsumerDetail,
  UserPrivacyAccessReason,
} from "@/features/consumer/types/consumerDetail";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";

/** 연 실값(이름 · 휴대폰 · 생년월일 · 배송지)을 지운 상세 — 가린 값은 서버에서 다시 받는다 */
function withoutPrivacy(detail: ConsumerDetail): ConsumerDetail {
  return {
    ...detail,
    birthday: null,
    identity: {
      ...detail.identity,
      unmasked: false,
      name: null,
      birthday: null,
      age: null,
      phone: null,
    },
    unmask: { ...detail.unmask, unmasked: false },
    addresses: { ...detail.addresses, content: [] },
  };
}

/**
 * 가린 정보를 연 상태 — 서버는 이 운영자에게 이 소비자만 10분 동안 연다. 다시 가리는 때는 넷이다.
 *
 * ① 다른 소비자로 가거나 화면을 떠날 때
 * ② 새로고침하거나 다시 들어왔을 때 — 이 자리에서 연 것이 아니면 값을 보이지 않고 바로 잠근다
 * ③ 10분이 지났을 때 — 이때만 앞서 고른 이유가 골라져 있다(`isExpired`)
 * ④ [다시 가리기]
 *
 * 가릴 때는 받아 둔 실값부터 지우고 서버를 잠근다. 소비자마다 따로 쓰도록 부르는 컴포넌트에 `key={userId}`를 준다.
 */
export function useUnmaskSession(detail: ConsumerDetail) {
  const { userId } = detail;
  const queryClient = useQueryClient();
  const { unmask, lock } = useConsumerDetailMutations(userId);
  const [isOpenedHere, setIsOpenedHere] = useState(false);
  const [isExpired, setIsExpired] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const lockMutate = lock.mutate;

  const isUnmasked = detail.identity.unmasked || detail.unmask.unmasked;
  const isOpen = isUnmasked && isOpenedHere;
  const serverRemaining = detail.unmask.remainingSeconds;

  const hide = useCallback(() => {
    queryClient.setQueryData<ConsumerDetail>(
      [CONSUMER_DETAIL_QUERY_KEY, userId],
      (prev) => prev && withoutPrivacy(prev)
    );
  }, [queryClient, userId]);

  const relock = useCallback(() => {
    hide();
    lockMutate();
  }, [hide, lockMutate]);

  // ②
  useEffect(() => {
    if (isUnmasked && !isOpenedHere) relock();
  }, [isUnmasked, isOpenedHere, relock]);

  // 가려지고 나면 다음에 여는 것은 새로 연 것이다
  useEffect(() => {
    if (!isUnmasked) return undefined;
    return () => setIsOpenedHere(false);
  }, [isUnmasked]);

  // ③ 남은 시간은 서버가 준 초를 받은 순간부터 센다
  useEffect(() => {
    if (!isOpen) return undefined;
    const seconds = serverRemaining ?? UNMASK_SESSION_FALLBACK_SECONDS;
    const deadline = Date.now() + seconds * 1000;
    setRemainingSeconds(seconds);
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemainingSeconds(left);
      if (left > 0) return;
      window.clearInterval(timer);
      setIsExpired(true);
      relock();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, serverRemaining, relock]);

  // ①
  const isUnmaskedRef = useRef(false);
  useEffect(() => {
    isUnmaskedRef.current = isUnmasked;
  }, [isUnmasked]);
  useEffect(
    () => () => {
      if (!isUnmaskedRef.current) return;
      isUnmaskedRef.current = false;
      hide();
      consumerDetailService
        .lock(userId)
        .catch(() => undefined)
        .finally(() =>
          queryClient.invalidateQueries({
            queryKey: [CONSUMER_DETAIL_QUERY_KEY, userId],
          })
        );
    },
    [hide, queryClient, userId]
  );

  const open = async (reason: UserPrivacyAccessReason) => {
    setIsOpenedHere(true);
    try {
      await unmask.mutateAsync({ reason });
      setIsExpired(false);
    } catch (error) {
      setIsOpenedHere(false);
      throw error;
    }
  };

  // ④ 다시 열려면 이유를 새로 고른다
  const close = () => {
    setIsExpired(false);
    relock();
  };

  return {
    isOpen,
    /** 다른 때에 연 값이 남아 와서 막 잠그는 중 — 값을 그리지 않는다 */
    isRelocking: isUnmasked && !isOpenedHere,
    isExpired,
    remainingSeconds,
    open,
    close,
    isOpening: unmask.isPending,
    isClosing: lock.isPending,
  };
}
