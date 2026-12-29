/** 서버 이력 이름 → 시안의 이름. 여기 없는 것은 서버 이름을 그대로 쓴다 */
export const MEMBER_HISTORY_LABELS: Record<string, string> = {
  SUSPENDED: "계정 이용 정지",
  WITHDRAWAL_REQUESTED: "탈퇴 신청",
  WITHDRAWAL_APPROVED: "탈퇴 승인",
  WITHDRAWAL_REJECTED: "탈퇴 반려",
};

/** 운영팀이 한 일은 이름, 회원이 한 일은 「브랜드」 · 「인플루언서」 */
export function historyActor(
  item: { actorType: string | null; actorName: string | null },
  memberNoun: string
) {
  if (item.actorType === "ADMIN") return item.actorName;
  return item.actorType === "SYSTEM" ? "시스템" : memberNoun;
}
