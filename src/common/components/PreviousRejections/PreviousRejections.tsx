import Notice from "@/common/components/Notice/Notice";
import { formatDateOnly } from "@/common/utils/formatDate";

/**
 * 이전 반려 1건 — 백엔드 `PreviousRejection`(12-03 수정요청 A-2).
 * 같은 연락처(인플루언서) · 사업자등록번호(브랜드) 해시로 찾은 다른 신청의 반려다.
 */
export interface PreviousRejection {
  applicationId: number;
  /** 반려 시각(UTC) */
  rejectedAt: string | null;
  reasonType: string | null;
  /** 운영자용 사유 라벨 */
  reasonLabel: string | null;
  reasonDetail: string | null;
}

/**
 * 「이전 반려 이력 있음 — 반려일 · 반려 사유」(12-03 수정요청 A-2).
 *
 * 참고 표시만 한다 — 서버도 신청을 막거나 자동 반려하지 않는다. 해시는 반려 + 1년에 지워지므로
 * 그보다 오래된 반려는 나오지 않는다. 이력이 없으면(빈 배열 · 옛 응답) 아무것도 그리지 않는다.
 */
export default function PreviousRejections(props: {
  rejections: Array<PreviousRejection> | null | undefined;
  /** 무엇이 같아 찾았는지 — "연락처" · "사업자등록번호" */
  matchedBy: string;
}) {
  const { rejections, matchedBy } = props;
  if (!rejections || rejections.length === 0) {
    return null;
  }

  return (
    <Notice tone="warn">
      <div>
        <b>이전 반려 이력 있음</b> — 같은 {matchedBy}로 반려된 신청{" "}
        {rejections.length}건 · 참고용이며 신청을 막지 않습니다
      </div>
      <ul className="mt-1 flex flex-col gap-0.5">
        {rejections.map((rejection) => (
          <li key={rejection.applicationId}>
            {formatDateOnly(rejection.rejectedAt)} 반려 ·{" "}
            {rejection.reasonLabel ?? rejection.reasonType ?? "사유 없음"}
            {rejection.reasonDetail && ` — ${rejection.reasonDetail}`}
          </li>
        ))}
      </ul>
    </Notice>
  );
}
