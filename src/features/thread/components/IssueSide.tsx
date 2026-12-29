import { KvList, KvRow } from "@/common/components/Panel/PanelSide";
import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import {
  MemberLinks,
  SideBody,
  SideSection,
  SideTitle,
  ViewLogs,
} from "@/features/thread/components/SideBlocks";
import {
  BRAND_MEMBER_DETAIL_PATH,
  CONTRACT_DETAIL_PATH,
  INFLUENCER_MEMBER_DETAIL_PATH,
  SETTLEMENT_DETAIL_PATH,
} from "@/features/thread/constants/params";
import type { ViewLog } from "@/features/thread/services/pairMock";
import type { IssuePanel } from "@/features/thread/types";
import {
  formatKstMonthDayTime,
  formatMonthDayTime,
  won,
} from "@/features/thread/utils/format";
import { issueTitle, type Proposal } from "@/features/thread/utils/issue";
import { cn } from "@/lib/utils";

/** 오른쪽 칸 — 누가 답할 차례인지, 금액이 어떻게 바뀌었는지 */
export default function IssueSide(props: {
  issue: IssuePanel;
  proposals: Array<Proposal>;
  logs: Array<ViewLog> | undefined;
}) {
  const { issue, proposals, logs } = props;
  const original = issue.settlement.originalRewardAmount;
  // 원래 금액으로 끝났으면 원래 금액 줄, 아니면 마지막 제안이 지금 금액이다
  const isOriginal = issue.status === "EXPIRED" || issue.status === "WITHDRAWN";
  const rows = [
    { id: 0, label: "원래 금액", at: null, amount: original },
    ...proposals.map((item) => ({
      id: item.id,
      label: `${item.name} ${item.action}`,
      at: item.at,
      amount: item.amount,
    })),
  ];

  return (
    <SideBody>
      <SideTitle>{issueTitle(issue)}</SideTitle>
      <KvList>
        {issue.status === "OPEN" ? (
          <KvRow label="합의 기한">
            {formatKstMonthDayTime(issue.deadlineAt)}까지
          </KvRow>
        ) : (
          issue.closedAt && (
            <KvRow label="종료">{formatMonthDayTime(issue.closedAt)}</KvRow>
          )
        )}
      </KvList>
      <SideSection title="인플루언서 리워드">
        <table className="w-full text-[13px] leading-5 tabular-nums text-sz-n-900">
          <tbody>
            {rows.map((row, index) => {
              const diff = row.amount - original;
              const isNow = isOriginal
                ? index === 0
                : index === rows.length - 1 && index > 0;
              return (
                <tr
                  key={row.id}
                  className={cn(
                    "border-b border-sz-n-100 last:border-b-0",
                    isNow && "font-semibold"
                  )}
                >
                  <th
                    scope="row"
                    className={cn(
                      "break-keep py-2.5 pr-2 text-left",
                      isNow ? "font-semibold" : "font-normal"
                    )}
                  >
                    {row.label}
                    {row.at && (
                      <span className="ml-1.5 text-[12px] font-normal text-sz-n-600">
                        {formatMonthDayTime(row.at).slice(0, 5)}
                      </span>
                    )}
                  </th>
                  <td className="whitespace-nowrap py-2.5 text-right">
                    {won(row.amount)}
                  </td>
                  <td className="w-[76px] whitespace-nowrap py-2.5 text-right font-normal text-sz-n-700">
                    {index > 0 &&
                      `${diff > 0 ? "+" : ""}${diff.toLocaleString("ko-KR")}`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </SideSection>
      <SideSection title="연결된 정보">
        <KvList>
          <KvRow label="정산">
            <PanelLink
              to={`${SETTLEMENT_DETAIL_PATH}/${issue.settlement.settlementId}`}
            >
              {issue.settlement.settlementNumber}
            </PanelLink>
          </KvRow>
          {issue.contract && (
            <KvRow label="계약">
              <PanelLink
                to={`${CONTRACT_DETAIL_PATH}/${issue.contract.contractId}`}
              >
                {issue.contract.contractNumber}
              </PanelLink>
            </KvRow>
          )}
          <KvRow label="브랜드">
            <MemberLinks
              name={issue.brand.name}
              path={`${BRAND_MEMBER_DETAIL_PATH}/${issue.brand.marketId}`}
              tab="BRAND"
            />
          </KvRow>
          <KvRow label="인플루언서">
            <MemberLinks
              name={issue.influencer.name}
              path={`${INFLUENCER_MEMBER_DETAIL_PATH}/${issue.influencer.creatorId}`}
              tab="INFLUENCER"
            />
          </KvRow>
        </KvList>
      </SideSection>
      <ViewLogs logs={logs} />
    </SideBody>
  );
}
