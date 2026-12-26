import dayjs from "dayjs";

/**
 * 지금 바로 다시 신청할 수 있는지. 서버가 아직 재신청 대기 기간을 두고 있어서(백엔드 요청 AF-25)
 * 가능일이 남아 있으면 「바로 다시 신청할 수 있다」고 적지 않는다. 서버가 제한을 없애 값이 사라지면 그대로 켜진다.
 */
export function canReapplyNow(reapplyAvailableOn: string | null | undefined) {
  return !reapplyAvailableOn || !dayjs(reapplyAvailableOn).isAfter(dayjs());
}
