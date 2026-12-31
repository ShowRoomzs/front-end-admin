import {
  InfoArea,
  InfoGroup,
  InfoRow,
} from "@/common/components/Panel/DetailBlocks";
import { TEXT_FAINT } from "@/common/components/Panel/panelStyle";
import { DEVICE_LABELS } from "@/features/consumer/constants/detail";
import { CONSUMER_PROVIDER_LABELS } from "@/features/consumer/constants/params";
import { useConsumerTerms } from "@/features/consumer/hooks/useConsumerDetail";
import type {
  ConsumerDetail,
  ConsumerTermsAgreement,
} from "@/features/consumer/types/consumerDetail";
import {
  count,
  eventDate,
  eventDateTime,
  retentionText,
} from "@/features/memberShared/utils/format";

function RequiredConsent({ row }: { row: ConsumerTermsAgreement | undefined }) {
  if (!row) return <>–</>;
  if (!row.agreed) return <>동의 기록 없음</>;
  return (
    <>
      {row.version ? `v${row.version.replace(/^v/i, "")}` : "동의"}{" "}
      <small>{eventDate(row.agreedAt)}</small>
    </>
  );
}

/** 동의했으면 동의한 날, 껐으면 끈 날과 「철회」, 한 번도 동의하지 않았으면 「동의 안 함」만 */
function OptionalConsent({ row }: { row: ConsumerTermsAgreement | undefined }) {
  if (!row) return <>–</>;
  if (row.agreed) {
    return (
      <>
        동의 <small>{eventDate(row.agreedAt)}</small>
      </>
    );
  }
  return (
    <>
      동의 안 함 {row.agreedAt && <small>{eventDate(row.agreedAt)} 철회</small>}
    </>
  );
}

/** 약관 동의 4줄 — 탈퇴하면 필수 2줄만 */
function ConsentGroup({ detail }: { detail: ConsumerDetail }) {
  const { data: consents } = useConsumerTerms(detail.userId);
  const rowOf = (type: string) =>
    consents?.find((row) => row.termsType === type);
  /*
    지금 서버의 선택 동의는 하나뿐이고 이름만 마케팅일 뿐 값은 광고성 정보 수신 동의다(`Users.marketingAgree`).
    두 동의를 따로 주는 서버(AF-53)에서는 각각 제 줄을 보인다 — 한쪽을 다른 쪽에 쓰지 않는다.
  */
  const advertising = rowOf("ADVERTISING_CONSENT");

  return (
    <InfoGroup title="약관 동의" isWideLabel>
      <InfoRow label="서비스 이용약관 동의 (필수)">
        <RequiredConsent row={rowOf("TERMS_OF_SERVICE")} />
      </InfoRow>
      <InfoRow label="개인정보 수집 및 이용 동의 (필수)">
        <RequiredConsent row={rowOf("PRIVACY_POLICY")} />
      </InfoRow>
      {detail.status !== "WITHDRAWN" && (
        <>
          <InfoRow label="광고성 정보 수신 동의 (선택)">
            <OptionalConsent row={advertising ?? rowOf("MARKETING_CONSENT")} />
          </InfoRow>
          <InfoRow label="마케팅 목적의 개인정보 수집 및 이용 동의 (선택)">
            {advertising ? (
              <OptionalConsent row={rowOf("MARKETING_CONSENT")} />
            ) : (
              <span className={TEXT_FAINT}>준비 중</span>
            )}
          </InfoRow>
        </>
      )}
    </InfoGroup>
  );
}

/** 상세 왼쪽 아래 — 계정 · 약관 동의(시안 13) */
export function ConsumerInfo({ detail }: { detail: ConsumerDetail }) {
  const { notification, lastLoginDevice } = detail;

  if (detail.status === "WITHDRAWN") {
    const withdrawnAt = detail.statusCard.withdrawal?.withdrawnAt;
    return (
      <InfoArea>
        <section>
          <h3 className="pb-0.5 pt-3 text-[13px] font-semibold leading-6 text-sz-n-900">
            계정
          </h3>
          <p className="pb-3 text-[13px] leading-5 text-sz-n-700">
            가입 정보, 본인확인 정보, 배송지, 좋아요와 팔로우는 탈퇴할 때 모두
            파기했습니다.
          </p>
        </section>
        <InfoGroup title="남아 있는 기록">
          <InfoRow label="주문 · 결제">{retentionText(withdrawnAt, 5)}</InfoRow>
          <InfoRow label="문의">{retentionText(withdrawnAt, 3)}</InfoRow>
        </InfoGroup>
        <ConsentGroup detail={detail} />
      </InfoArea>
    );
  }

  const device = lastLoginDevice && DEVICE_LABELS[lastLoginDevice];
  return (
    <InfoArea>
      <InfoGroup title="계정">
        <InfoRow label="가입 수단">
          {CONSUMER_PROVIDER_LABELS[detail.providerType] ?? detail.providerType}
        </InfoRow>
        <InfoRow label="최근 로그인">
          {eventDateTime(detail.lastLoginAt)}{" "}
          {device && <small>{device}</small>}
        </InfoRow>
        <InfoRow label="앱 푸시 알림">
          {notification.appPushOn ? "켬" : "끔"}
          {notification.deviceRegistered === false && (
            <small> 주문 알림도 기기에 뜨지 않음</small>
          )}
        </InfoRow>
        <InfoRow label="좋아요">{count(detail.productWishlistCount)}개</InfoRow>
        <InfoRow label="팔로우 쇼룸">
          {count(detail.followedShowroomCount)}곳
        </InfoRow>
      </InfoGroup>
      <ConsentGroup detail={detail} />
    </InfoArea>
  );
}
