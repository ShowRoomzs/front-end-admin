import { UNMASK_SESSION_FALLBACK_SECONDS } from "@/features/consumer/constants/detail";
import type { UserPrivacyAccessReason } from "@/features/consumer/types/consumerDetail";
import { ORDER_QUERY_KEYS } from "@/features/order/constants/queryKeys";
import { orderService } from "@/features/order/services/orderService";
import type { AdminOrderDetail } from "@/features/order/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";

/** 연 값을 지운 상세 — 가린 값은 서버에서 다시 받는다 */
function withoutPrivacy(detail: AdminOrderDetail): AdminOrderDetail {
  const { recipient } = detail;
  return {
    ...detail,
    recipient: {
      ...recipient,
      phone: "",
      zipCode: null,
      address: "",
      detailAddress: null,
      memo: null,
      privacy: { ...recipient.privacy, unmasked: false },
    },
  };
}

/**
 * 받는 사람의 연락처 · 주소 · 배송 메모를 10분 동안 연다. 10분이 지나거나, [다시 가리기]를 누르거나, 화면을
 * 떠나면 받아 둔 값부터 지우고 서버를 잠근다. 이 자리에서 연 것이 아니면 보이지 않고 바로 잠근다.
 * 주문마다 따로 쓰도록 부르는 컴포넌트에 `key={orderId}`를 준다.
 */
export function useRecipientUnmask(detail: AdminOrderDetail) {
  const { orderId } = detail;
  const { unmasked, remainingSeconds: serverRemaining } =
    detail.recipient.privacy;
  const queryClient = useQueryClient();
  const [isOpenedHere, setIsOpenedHere] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const isOpen = unmasked && isOpenedHere;

  const relock = useCallback(() => {
    const queryKey = [ORDER_QUERY_KEYS.DETAIL, orderId];
    queryClient.setQueryData<AdminOrderDetail>(
      queryKey,
      (prev) => prev && withoutPrivacy(prev)
    );
    orderService
      .lock(orderId)
      .catch(() => undefined)
      .finally(() => queryClient.invalidateQueries({ queryKey }));
  }, [queryClient, orderId]);

  const unmask = useMutation({
    mutationFn: (reason: UserPrivacyAccessReason) =>
      orderService.unmask(orderId, reason),
    onSuccess: (data) => {
      setIsOpenedHere(true);
      queryClient.setQueryData([ORDER_QUERY_KEYS.DETAIL, orderId], data);
    },
  });

  useEffect(() => {
    if (unmasked && !isOpenedHere) relock();
  }, [unmasked, isOpenedHere, relock]);

  // 가려지고 나면 다음에 여는 것은 새로 연 것이다
  useEffect(() => {
    if (!unmasked) return undefined;
    return () => setIsOpenedHere(false);
  }, [unmasked]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const seconds = serverRemaining ?? UNMASK_SESSION_FALLBACK_SECONDS;
    const deadline = Date.now() + seconds * 1000;
    setRemainingSeconds(seconds);
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemainingSeconds(left);
      if (left === 0) relock();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, serverRemaining, relock]);

  const isOpenRef = useRef(false);
  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);
  useEffect(
    () => () => {
      if (!isOpenRef.current) return;
      isOpenRef.current = false;
      relock();
    },
    [relock]
  );

  return {
    isOpen,
    /** 다른 때에 연 값이 남아 와서 막 잠그는 중 — 값을 그리지 않는다 */
    isHidden: unmasked && !isOpenedHere,
    remainingSeconds,
    open: unmask.mutateAsync,
    isOpening: unmask.isPending,
    close: relock,
  };
}
