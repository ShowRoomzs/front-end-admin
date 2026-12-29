import { KvList, KvRow, PanelSide } from "@/common/components/Panel/PanelSide";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import { PANEL_BTN } from "@/common/components/Panel/panelStyle";
import {
  SideGroup,
  SideList,
  SideNote,
  SideRow,
} from "@/common/components/Panel/SideList";
import { PanelMain } from "@/common/components/Panel/SplitPanel";
import { DEV_MOCK_ENABLED } from "@/common/utils/devMock";
import ReasonList from "@/features/thread/components/ReasonList";
import RecordList from "@/features/thread/components/RecordList";
import {
  MemberLinks,
  PaneHead,
  SideBody,
  SideSection,
  SideTitle,
  SideWork,
  ViewLogs,
} from "@/features/thread/components/SideBlocks";
import {
  BRAND_MEMBER_DETAIL_PATH,
  GROUP_BUY_DETAIL_PATH,
  INFLUENCER_MEMBER_DETAIL_PATH,
  THREAD_READ_REASONS,
} from "@/features/thread/constants/params";
import {
  useMockAction,
  usePairMessages,
  usePairSearch,
  useRecentPairs,
  useViewLogs,
} from "@/features/thread/hooks/useChannelExtras";
import {
  pairMock,
  pairName,
  type PairThread,
} from "@/features/thread/services/pairMock";
import { formatListTime } from "@/features/thread/utils/format";
import dayjs from "dayjs";
import { useState } from "react";
import type { ReactNode } from "react";

/**
 * 「스레드」 — 두 사람의 1:1 스레드를 찾아 사유를 고르고 읽는다.
 * 찾기와 본 기록 모두 서버 대기(AJ-56)라 배포본은 안내 한 줄만 보인다.
 */
export default function PairPanels(props: {
  toolbar: ReactNode;
  keyword: string;
  selectedParam: number | null;
  onSelect: (id: number) => void;
}) {
  const { toolbar, keyword, selectedParam, onSelect } = props;
  const found = usePairSearch(keyword);
  const recent = useRecentPairs();
  const rows = keyword
    ? found?.map((pair) => ({
        pair,
        date: undefined as string | undefined,
        note: pair.endedOn
          ? `${dayjs(pair.endedOn).format("MM.DD")} 연결 종료`
          : pair.groupBuys.map((item) => item.title).join(", "),
      }))
    : recent?.map(({ pair, last }) => ({
        pair,
        date: formatListTime(last.at),
        note: `${last.by} · ${last.reason}`,
      }));
  const selected = rows?.find((row) => row.pair.id === selectedParam)?.pair;

  return (
    <>
      <PanelMain>
        {toolbar}
        {!DEV_MOCK_ENABLED ? (
          <SideNote>스레드 찾기는 준비 중입니다</SideNote>
        ) : !rows ? (
          <SideNote>불러오는 중</SideNote>
        ) : rows.length === 0 ? (
          <SideNote>
            {keyword
              ? `「${keyword}」에 맞는 것이 없습니다`
              : "최근에 본 스레드가 없습니다"}
          </SideNote>
        ) : (
          <SideList scrollKey={keyword}>
            <SideGroup
              title={keyword ? "찾은 스레드" : "최근에 본 스레드"}
              count={keyword ? rows.length : undefined}
            >
              {rows.map(({ pair, date, note }) => {
                const isOn = pair.id === selected?.id;
                return (
                  <SideRow
                    key={pair.id}
                    isOn={isOn}
                    onSelect={() => onSelect(pair.id)}
                    className={`px-5 py-3 ${isOn ? "bg-sz-accent-50" : "hover:bg-sz-n-50"}`}
                  >
                    <span className="flex items-baseline justify-between gap-3 leading-[22px]">
                      <b className="truncate text-[14px] font-semibold text-sz-n-900">
                        {pairName(pair)}
                      </b>
                      <span className="shrink-0 text-[13px] tabular-nums text-sz-n-700">
                        {date}
                      </span>
                    </span>
                    <span className="block truncate text-[13px] leading-[21px] text-sz-n-700">
                      {note}
                    </span>
                  </SideRow>
                );
              })}
            </SideGroup>
          </SideList>
        )}
      </PanelMain>
      {selected ? (
        <PairDetail key={selected.id} pair={selected} />
      ) : (
        <>
          <PanelMain hasLeftLine>
            {DEV_MOCK_ENABLED && (!keyword || (rows?.length ?? 0) > 0) && (
              <PanelEmpty>
                {keyword
                  ? "왼쪽에서 스레드를 고르세요"
                  : "브랜드, 쇼룸, 공구 이름이나 계약번호로 찾으세요"}
              </PanelEmpty>
            )}
          </PanelMain>
          <PanelSide>{null}</PanelSide>
        </>
      )}
    </>
  );
}

function PairDetail(props: { pair: PairThread }) {
  const { pair } = props;
  const [isOpen, setIsOpen] = useState(false);
  const logKey = `pair-${pair.id}`;
  const logs = useViewLogs(logKey);
  const { mutate, isPending } = useMockAction<void>();
  const day = (date: string) => dayjs(date).format("YYYY.MM.DD");

  return (
    <>
      <PanelMain hasLeftLine>
        <PaneHead title={pairName(pair)}>
          {isOpen && (
            <button
              type="button"
              className={PANEL_BTN}
              onClick={() => setIsOpen(false)}
            >
              스레드 닫기
            </button>
          )}
        </PaneHead>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">
          {isOpen ? (
            <PairRecords pair={pair} />
          ) : (
            <>
              <h3 className="mb-1 pt-5 text-[16px] font-semibold leading-6 text-sz-n-900">
                스레드 열람 사유
              </h3>
              <ReasonList
                reasons={THREAD_READ_REASONS}
                isPending={isPending}
                onPick={(reason) =>
                  mutate(() => pairMock.addLog(logKey, reason), {
                    onSuccess: () => setIsOpen(true),
                  })
                }
              />
            </>
          )}
        </div>
      </PanelMain>
      <PanelSide>
        <SideBody>
          <SideTitle>{pair.endedOn ? "연결 종료" : "연결 중"}</SideTitle>
          <KvList>
            <KvRow label="연결일">{day(pair.connectedOn)}</KvRow>
            {pair.endedOn && (
              <>
                <KvRow label="종료일">{day(pair.endedOn)}</KvRow>
                <KvRow label="삭제 예정">
                  {dayjs(pair.endedOn).add(1, "year").format("YYYY.MM.DD")}
                </KvRow>
              </>
            )}
            <KvRow label="브랜드">
              <MemberLinks
                name={pair.brand.name}
                path={`${BRAND_MEMBER_DETAIL_PATH}/${pair.brand.id}`}
                tab="BRAND"
              />
            </KvRow>
            <KvRow label="인플루언서">
              <MemberLinks
                name={pair.influencer.name}
                path={`${INFLUENCER_MEMBER_DETAIL_PATH}/${pair.influencer.id}`}
                tab="INFLUENCER"
              />
            </KvRow>
          </KvList>
          {pair.groupBuys.length > 0 && (
            <SideSection title="두 사람의 공구">
              <ul>
                {pair.groupBuys.map((item) => (
                  <SideWork
                    key={item.id}
                    title={item.title}
                    to={`${GROUP_BUY_DETAIL_PATH}/${item.id}`}
                    note={item.note}
                  />
                ))}
              </ul>
            </SideSection>
          )}
          <ViewLogs logs={logs} />
        </SideBody>
      </PanelSide>
    </>
  );
}

function PairRecords(props: { pair: PairThread }) {
  const messages = usePairMessages(props.pair);
  return messages ? <RecordList messages={messages} issue={null} /> : null;
}
