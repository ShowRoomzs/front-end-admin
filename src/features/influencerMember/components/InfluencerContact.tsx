import { LINK_CLASS } from "@/common/components/Panel/panelStyle";
import { useOperatorChannel } from "@/features/influencerMember/hooks/useOperatorChannel";
import type { AdminCreatorDetail } from "@/features/influencerMember/types";
import { instagramHandle } from "@/features/influencerMember/utils/view";
import {
  ChannelRow,
  ContactSection,
} from "@/features/memberShared/components/panel/MemberSections";
import { threadPath } from "@/features/memberShared/constants/params";
import { externalHref } from "@/features/memberShared/utils/format";

/** 연락처 — 이름과 휴대폰은 가리지 않는다(AF-41). 생년월일만 사유를 고르고 본다 */
export function InfluencerContact(props: {
  detail: AdminCreatorDetail;
  /** 상세 화면 — 운영팀 채널까지 */
  isFull?: boolean;
  keyword?: string;
}) {
  const { detail, isFull = false, keyword } = props;
  const { basic, identity, rail } = detail;
  const channel = useOperatorChannel(
    isFull ? rail.operatorChannelThreadId : null,
    basic.showroomName
  );
  const links = [
    basic.instagramUrl && {
      label: `인스타그램 ${instagramHandle(basic.instagramUrl)}`,
      url: basic.instagramUrl,
    },
    basic.showroomUrl && { label: "쇼룸 보기", url: basic.showroomUrl },
  ].filter((link) => !!link);

  return (
    <ContactSection
      title="연락처"
      name={identity.name}
      lastLoginAt={basic.lastLoginAt}
      phone={identity.phone}
      keyword={keyword}
      isMasked={identity.phone?.includes("*")}
      email={basic.businessEmail}
    >
      {links.length > 0 && (
        <span className="flex flex-wrap gap-x-4">
          {links.map((link) => (
            <a
              key={link.label}
              href={externalHref(link.url)}
              target="_blank"
              rel="noreferrer"
              className={LINK_CLASS}
            >
              {link.label} ↗
            </a>
          ))}
        </span>
      )}
      {isFull && rail.operatorChannelThreadId !== null && (
        <ChannelRow
          to={threadPath(rail.operatorChannelThreadId)}
          lastMessageAt={channel?.lastMessageAt}
          unread={channel?.unreadCount}
        />
      )}
    </ContactSection>
  );
}
