import { LineGroup, LineRow } from "@/common/components/Panel/LineList";
import {
  PageTitleBar,
  PanelSearch,
} from "@/common/components/Panel/PageTitleBar";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import { SideList } from "@/common/components/Panel/SideList";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import {
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { useLeaveGuard } from "@/common/hooks/useLeaveGuard";
import { useListUrlState } from "@/common/hooks/useListUrlState";
import { getApiError } from "@/common/utils/apiError";
import { formatDateOnly } from "@/common/utils/formatDate";
import NoticeEditor from "@/features/notice/components/NoticeEditor";
import {
  NOTICE_KEYS,
  NOTICE_URL_DEFAULTS,
} from "@/features/notice/constants/params";
import {
  useNotice,
  useNoticeGroups,
} from "@/features/notice/hooks/useNoticeQueries";
import type { NoticeListItem } from "@/features/notice/types/notice";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Navigate, useParams } from "react-router-dom";

/** 공지 관리(시안 09) — 목록과 쓰는 칸을 한 화면에. 소비자 앱 마이 > 공지사항에 보인다 */
export default function NoticePage() {
  const { params, selectedParam, setParams, select } =
    useListUrlState(NOTICE_URL_DEFAULTS);
  const { keyword } = params;
  const { groups, isPending, isError, refetch } = useNoticeGroups(keyword);
  const queryClient = useQueryClient();

  const [isNewOpen, setIsNewOpen] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  // 저장 · 취소 뒤 쓰는 칸을 새로 그린다
  const [revision, setRevision] = useState(0);
  const { guard, leaveDialog } = useLeaveGuard(isDirty);

  const notices = groups.flatMap((group) => group.notices);
  const isEmpty = !isPending && !isError && !keyword && notices.length === 0;
  const isCreating = isNewOpen || isEmpty;
  const selectedId = isCreating
    ? null
    : (selectedParam ?? notices[0]?.noticeId ?? null);
  const detail = useNotice(selectedId);

  const handleSaved = () => {
    setRevision((value) => value + 1);
    if (!isCreating) return;
    // 등록 응답을 쓰지 않고 새 목록에서 찾는다 — 번호는 등록한 차례대로 커진다
    const ids = (
      queryClient.getQueryData<Array<NoticeListItem>>(NOTICE_KEYS.LIST) ?? []
    ).map((notice) => notice.noticeId);
    setIsNewOpen(false);
    setParams({ keyword: "" }, ids.length > 0 ? Math.max(...ids) : null);
  };

  return (
    <>
      <PageTitleBar title="공지 관리">
        <PanelSearch
          key={keyword}
          keyword={keyword}
          // 본문 검색은 서버를 기다린다(AJ-35 ④)
          placeholder="제목 검색"
          ariaLabel="공지 검색"
          onSearch={(next) =>
            guard(() => {
              setIsNewOpen(false);
              setParams({ keyword: next });
            })
          }
        />
        <button
          type="button"
          className={PANEL_BTN_PRIMARY}
          onClick={() =>
            guard(() => {
              setIsNewOpen(true);
              setRevision((value) => value + 1);
            })
          }
        >
          공지 등록
        </button>
      </PageTitleBar>
      <SplitPanel layout="editor">
        <PanelMain>
          {isPending ? (
            <PanelEmpty>불러오는 중</PanelEmpty>
          ) : isError ? (
            <PanelEmpty
              title="불러오지 못했습니다"
              action={
                <button
                  type="button"
                  className={PANEL_BTN}
                  onClick={() => void refetch()}
                >
                  다시 시도
                </button>
              }
            />
          ) : notices.length === 0 ? (
            <PanelEmpty>
              {keyword
                ? `「${keyword}」에 맞는 공지가 없습니다`
                : "등록한 공지가 없습니다"}
            </PanelEmpty>
          ) : (
            <SideList scrollKey={keyword}>
              {groups.map((group) => (
                <LineGroup
                  key={group.title}
                  title={group.title}
                  count={group.notices.length}
                >
                  {group.notices.map((notice) => (
                    <LineRow
                      key={notice.noticeId}
                      title={notice.title}
                      date={formatDateOnly(notice.createdAt)}
                      isOn={notice.noticeId === selectedId}
                      isQuiet={notice.status === "ENDED"}
                      onSelect={() => {
                        if (notice.noticeId === selectedId) return;
                        guard(() => {
                          setIsNewOpen(false);
                          select(notice.noticeId);
                        });
                      }}
                    />
                  ))}
                </LineGroup>
              ))}
            </SideList>
          )}
        </PanelMain>
        <PanelMain hasLeftLine>
          {isCreating || (detail.data && selectedId !== null) ? (
            <NoticeEditor
              key={`${selectedId ?? "new"}-${revision}`}
              notice={isCreating ? null : (detail.data ?? null)}
              onDirtyChange={setIsDirty}
              onCancel={() => {
                setIsNewOpen(false);
                setRevision((value) => value + 1);
              }}
              onSaved={handleSaved}
            />
          ) : detail.isError ? (
            <PanelEmpty>
              {getApiError(detail.error).status === 404
                ? "없는 공지입니다"
                : "불러오지 못했습니다"}
            </PanelEmpty>
          ) : (
            selectedId !== null && <PanelEmpty>불러오는 중</PanelEmpty>
          )}
        </PanelMain>
      </SplitPanel>
      {leaveDialog}
    </>
  );
}

/** 옛 수정 화면 주소 — 그 공지를 연 채로 보여 준다 */
export function NoticeLinkRedirect() {
  const id = Number(useParams().noticeId);
  return (
    <Navigate
      to={id > 0 ? `/support/notice?sel=${id}` : "/support/notice"}
      replace
    />
  );
}
