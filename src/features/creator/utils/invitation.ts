/**
 * 이 신청을 초대한 브랜드. 신청 응답에 아직 없는 값이라 개발 모드에서만 예시로 그린다.
 * 배포본은 undefined — 초대 안내와 「가입 경로」 줄을 그리지 않는다.
 */
export function getInvitedBrandName(
  applicationId: number
): string | null | undefined {
  if (!import.meta.env.DEV) {
    return undefined;
  }
  return applicationId % 2 === 1 ? "글로우랩" : null;
}
