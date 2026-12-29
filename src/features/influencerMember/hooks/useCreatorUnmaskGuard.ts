import { INFLUENCER_MEMBER_QUERY_KEYS } from "@/features/influencerMember/constants/params";
import { adminCreatorService } from "@/features/influencerMember/services/adminCreatorService";
import type { AdminCreatorDetail } from "@/features/influencerMember/types";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

/**
 * 연 개인정보는 이 화면에만 남긴다 — 10분이 지나면 다시 읽어 가리고,
 * 화면을 떠나거나 다른 인플루언서로 가면 서버를 잠그고 받아 둔 실값도 지운다.
 */
export function useCreatorUnmaskGuard(
  creatorId: number,
  detail: AdminCreatorDetail | undefined
) {
  const queryClient = useQueryClient();
  const isUnmasked = detail?.unmask.unmasked ?? false;
  const remainingSeconds = detail?.unmask.remainingSeconds ?? null;

  useEffect(() => {
    if (!isUnmasked || remainingSeconds === null) return;
    const timer = window.setTimeout(
      () =>
        queryClient.invalidateQueries({
          queryKey: [INFLUENCER_MEMBER_QUERY_KEYS.DETAIL, creatorId],
        }),
      (remainingSeconds + 1) * 1000
    );
    return () => window.clearTimeout(timer);
  }, [detail, isUnmasked, remainingSeconds, queryClient, creatorId]);

  const isUnmaskedRef = useRef(false);
  useEffect(() => {
    isUnmaskedRef.current = isUnmasked;
  }, [isUnmasked]);

  useEffect(
    () => () => {
      if (!isUnmaskedRef.current) return;
      isUnmaskedRef.current = false;
      const queryKey = [INFLUENCER_MEMBER_QUERY_KEYS.DETAIL, creatorId];
      queryClient.setQueryData<AdminCreatorDetail>(
        queryKey,
        (prev) =>
          prev && {
            ...prev,
            identity: {
              ...prev.identity,
              unmasked: false,
              name: null,
              birthday: null,
              age: null,
              phone: null,
            },
            unmask: { ...prev.unmask, unmasked: false },
          }
      );
      adminCreatorService
        .lock(creatorId)
        .catch(() => undefined)
        .finally(() => queryClient.invalidateQueries({ queryKey }));
    },
    [creatorId, queryClient]
  );
}
