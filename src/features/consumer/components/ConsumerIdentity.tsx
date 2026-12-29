import { CopyButton } from "@/common/components/Panel/CopyButton";
import { PanelSection } from "@/common/components/Panel/PanelSide";
import { LINK_CLASS, TEXT_FAINT } from "@/common/components/Panel/panelStyle";
import { Highlight } from "@/features/consumer/components/Highlight";
import { UnmaskModal } from "@/features/consumer/components/UnmaskModal";
import { useUnmaskSession } from "@/features/consumer/hooks/useUnmaskSession";
import type { ConsumerDetail } from "@/features/consumer/types/consumerDetail";
import { formatCountdown, phoneKeyword } from "@/features/consumer/utils/view";
import { eventDate } from "@/features/memberShared/utils/format";
import { useState } from "react";

/** 이름 · 휴대폰 — 가리는 것은 서버가 한다. 다시 받는 동안에는 비운다 */
function NameAndPhone(props: {
  name: string | null;
  phone: string | null;
  keyword?: string;
  isOpen?: boolean;
  note?: string;
}) {
  const { name, phone, keyword = "", isOpen = false, note } = props;

  return (
    <div className="grid gap-0.5 text-[13px] leading-[22px]">
      <b className="font-semibold">
        {name ?? <span className={TEXT_FAINT}>—</span>}
      </b>
      <span>
        <b className="text-[16px] font-semibold tabular-nums">
          {phone ? (
            <Highlight text={phone} keyword={phoneKeyword(keyword)} />
          ) : (
            <span className={TEXT_FAINT}>—</span>
          )}
        </b>
        {isOpen && phone && <CopyButton text={phone} />}
      </span>
      {note && <span className="text-sz-n-600">{note}</span>}
    </div>
  );
}

/** 목록 요약의 본인확인 정보 — 여기서는 열 수 없다. `key={userId}`로 쓴다 */
export function ConsumerIdentitySummary(props: {
  detail: ConsumerDetail;
  /** 휴대폰 뒤 4자리로 찾았으면 그 부분을 파랗게 */
  keyword: string;
}) {
  const { detail, keyword } = props;
  const { isRelocking } = useUnmaskSession(detail);
  const { name, phone } = detail.identity;

  return (
    <PanelSection title="본인확인 정보">
      <NameAndPhone
        name={isRelocking ? null : name}
        phone={isRelocking ? null : phone}
        keyword={keyword}
        note="가린 정보는 상세에서 사유를 고르고 봅니다"
      />
    </PanelSection>
  );
}

/** 상세의 본인확인 정보 — 최고관리자가 이유를 고르면 10분 동안 열린다. `key={userId}`로 쓴다 */
export function ConsumerIdentity({ detail }: { detail: ConsumerDetail }) {
  const session = useUnmaskSession(detail);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { isOpen, isRelocking } = session;
  const { identity, unmask, histories } = detail;
  const lastReason = histories.content.find(
    (item) => item.eventType === "PRIVACY_UNMASKED"
  )?.detail;
  const rows = [
    {
      label: "생년월일",
      value: isRelocking ? null : identity.birthday?.replaceAll("-", "."),
    },
    { label: "성별", value: identity.genderLabel },
    {
      label: "본인확인일",
      value: eventDate(identity.firstVerifiedAt ?? identity.renewedAt),
    },
  ];

  return (
    <PanelSection
      title="본인확인 정보"
      action={
        isOpen ? (
          <button
            type="button"
            className={`${LINK_CLASS} text-[12px]`}
            disabled={session.isClosing}
            onClick={session.close}
          >
            다시 가리기
          </button>
        ) : (
          unmask.allowed && (
            <button
              type="button"
              className={`${LINK_CLASS} text-[12px]`}
              onClick={() => setIsModalOpen(true)}
            >
              가린 정보 보기
            </button>
          )
        )
      }
    >
      <NameAndPhone
        name={isRelocking ? null : identity.name}
        phone={isRelocking ? null : identity.phone}
        isOpen={isOpen}
      />
      <dl className="mt-1 grid grid-cols-[72px_minmax(0,1fr)] text-[13px] leading-[22px]">
        {rows.map((row) => (
          <div key={row.label} className="contents">
            <dt className="text-sz-n-600">{row.label}</dt>
            <dd className="tabular-nums">{row.value ?? "—"}</dd>
          </div>
        ))}
      </dl>
      {isOpen && (
        <p className="mt-1.5 text-[12px] leading-[18px] text-sz-n-600">
          <b className="font-semibold tabular-nums text-sz-n-900">
            {formatCountdown(session.remainingSeconds)}
          </b>{" "}
          뒤에 다시 가려집니다{lastReason && ` · ${lastReason}`}
        </p>
      )}
      {isModalOpen && (
        <UnmaskModal
          nickname={detail.nickname}
          isNameMasked={!!identity.name?.includes("*")}
          defaultReason={session.isExpired ? unmask.lastReason : null}
          isSubmitting={session.isOpening}
          onClose={() => setIsModalOpen(false)}
          onSubmit={session.open}
        />
      )}
    </PanelSection>
  );
}
