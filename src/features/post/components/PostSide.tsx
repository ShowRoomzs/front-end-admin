import { DueLabel } from "@/common/components/Panel/DueText";
import {
  KvList,
  KvRow,
  PanelActions,
} from "@/common/components/Panel/PanelSide";
import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import {
  LINK_CLASS,
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { useBusinessHolidays, useFormatDue } from "@/common/hooks/useDue";
import {
  describeDueDate,
  formatEventTime,
  getBusinessDueDate,
  type DueInfo,
} from "@/common/utils/dueText";
import { formatDateOnly, formatDateTimeShort } from "@/common/utils/formatDate";
import PostActionDialog, {
  type PostActionKind,
} from "@/features/post/components/PostActionDialog";
import PostHistoryDialog from "@/features/post/components/PostHistoryDialog";
import {
  DELETE_REASON_LABEL,
  REVIEW_BUSINESS_DAYS,
  STATUS_LABEL,
} from "@/features/post/constants/params";
import { useRestorePost } from "@/features/post/hooks/useRestorePost";
import type { AdminPostDetail, AdminPostReport } from "@/features/post/types";
import {
  countReasons,
  formatClause,
  formatHandled,
  getSuspension,
} from "@/features/post/utils/postText";
import { useState } from "react";
import type { ReactNode } from "react";

function Section(props: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5 border-t border-sz-n-200 pt-[18px]">
      <h3 className="mb-2 text-[14px] font-semibold leading-[22px] text-sz-n-900">
        {props.title}
      </h3>
      {props.children}
    </section>
  );
}

/** 신고 원문 — 사유 · 쓴 글 · 때와 신고한 소비자 */
export function ReportList(props: { reports: Array<AdminPostReport> }) {
  return (
    <ul className="divide-y divide-sz-n-100 [&>li]:py-3 [&>li:first-child]:pt-0 [&>li:last-child]:pb-0">
      {props.reports.map((report) => (
        <li key={report.reportId}>
          <p className="text-[14px] font-semibold leading-[22px] text-sz-n-900">
            {report.reasonLabel ?? "기타"}
          </p>
          {report.reasonDetail && (
            <p className="whitespace-pre-line break-keep text-[14px] leading-[22px] text-sz-n-900 [overflow-wrap:anywhere]">
              {report.reasonDetail}
            </p>
          )}
          <p className="mt-0.5 text-[12px] leading-[18px] tabular-nums text-sz-n-600">
            {formatEventTime(report.reportedAt)}
            {report.reporterUserId && (
              <>
                {" · "}
                <PanelLink
                  to={`/member/list/${report.reporterUserId}`}
                  isNewTab
                >
                  {report.reporterMaskedName ?? "소비자"}
                </PanelLink>
              </>
            )}
          </p>
        </li>
      ))}
    </ul>
  );
}

function ReasonCounts(props: { reports: Array<AdminPostReport> }) {
  return countReasons(props.reports).map(({ label, count }) => (
    <span key={label} className="block">
      {label} {count.toLocaleString()}건
    </span>
  ));
}

/** 신고 기한 — 서버가 주지 않아 첫 신고 때부터 3영업일을 센다(AJ-15) */
function useDue(post: AdminPostDetail): DueInfo | null {
  const holidays = useBusinessHolidays();
  const formatDue = useFormatDue();
  if (post.monitoringStatus === "UNDER_REVIEW") {
    const dueAt = post.appeal?.reviewDueAt;
    return dueAt ? formatDue(dueAt, "business") : null;
  }
  const from = post.reports?.firstPendingAt;
  if (post.monitoringStatus !== "REPORTED" || !from) return null;
  return describeDueDate(
    getBusinessDueDate(from, REVIEW_BUSINESS_DAYS, holidays),
    "business",
    holidays
  );
}

/** 시안 11 오른쪽 — 신고 · 이의 신청 · 처리 결과와 버튼. 게시물이 바뀌면 `key`로 새로 그린다 */
export default function PostSide(props: {
  post: AdminPostDetail;
  /** 「신고 · 이의 신청」 탭 — 원문을 보여 주고 처리한다. 「전체」는 요약만 */
  isTaskView: boolean;
  onShowTask: () => void;
  /** 처리했거나 이미 처리된 게시물 — 다음 게시물을 연다 */
  onDone: (postId: number) => void;
}) {
  const { post, isTaskView, onShowTask, onDone } = props;
  const [dialog, setDialog] = useState<PostActionKind | "history" | null>(null);
  const restore = useRestorePost(post.postId);
  const due = useDue(post);
  const { monitoringStatus: status, appeal, author, metrics } = post;
  const isTask = status === "REPORTED" || status === "UNDER_REVIEW";
  const suspension = getSuspension(post);
  const reports = post.reports?.items ?? [];
  const shownReports =
    status === "REPORTED"
      ? reports.filter((report) => report.status === "PENDING")
      : reports;
  const reportTitle = `신고 ${shownReports.length.toLocaleString()}건`;
  const hasHistory = !isTask && (reports.length > 0 || suspension !== null);

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-4">
        <div className="mb-2.5 flex items-baseline justify-between gap-3">
          <h2 className="text-[17px] font-semibold leading-[26px] text-sz-n-900">
            {status === "REPORTED" ? reportTitle : STATUS_LABEL[status]}
          </h2>
          <span className="shrink-0 text-[13px] tabular-nums text-sz-n-900">
            {isTask
              ? due && <DueLabel due={due} />
              : hasHistory && (
                  <button
                    type="button"
                    className={LINK_CLASS}
                    onClick={() => setDialog("history")}
                  >
                    처리 기록 보기
                  </button>
                )}
          </span>
        </div>

        {status === "REPORTED" &&
          (isTaskView ? (
            <ReportList reports={shownReports} />
          ) : (
            <KvList>
              <KvRow label="사유">
                <ReasonCounts reports={shownReports} />
              </KvRow>
              <KvRow label="첫 신고">
                {formatDateTimeShort(post.reports?.firstPendingAt ?? null)}
              </KvRow>
            </KvList>
          ))}

        {status === "UNDER_REVIEW" && (
          <>
            <p className="whitespace-pre-line break-keep text-[14px] leading-[22px] text-sz-n-900 [overflow-wrap:anywhere]">
              {appeal?.content}
            </p>
            <p className="mt-0.5 text-[12px] leading-[18px] tabular-nums text-sz-n-600">
              {formatHandled(
                appeal?.submittedAt ?? null,
                author?.showroomName ?? null
              )}
            </p>
            {isTaskView && (
              <>
                <Section title="노출 중지 사유">
                  <KvList>
                    <KvRow label="사유">{suspension?.reasonLabel ?? "–"}</KvRow>
                    {suspension?.policyRef && (
                      <KvRow label="운영정책">
                        {formatClause(suspension.policyRef)}
                      </KvRow>
                    )}
                    <KvRow label="중지한 때">
                      {[
                        formatDateTimeShort(suspension?.suspendedAt ?? null),
                        suspension?.suspendedByName,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </KvRow>
                  </KvList>
                </Section>
                {reports.length > 0 && (
                  <Section title={reportTitle}>
                    <ReportList reports={reports} />
                  </Section>
                )}
              </>
            )}
          </>
        )}

        {!isTask && (suspension || reports.length > 0 || post.deletedAt) && (
          <KvList>
            {post.deletedAt && (
              <>
                <KvRow label="사유">
                  {post.deleteReason
                    ? DELETE_REASON_LABEL[post.deleteReason]
                    : "–"}
                </KvRow>
                <KvRow label="삭제한 때">
                  {formatDateTimeShort(post.deletedAt)}
                </KvRow>
                {post.purgeAt && (
                  <KvRow label="파기 예정일">
                    {formatDateOnly(post.purgeAt)}
                  </KvRow>
                )}
              </>
            )}
            {status === "SUSPENDED" && suspension?.appealDeadline && (
              <KvRow label="이의 신청 기한">
                {formatEventTime(suspension.appealDeadline).slice(0, -6)}까지
              </KvRow>
            )}
            {post.groupBuy?.editedAfterHideAt && (
              <KvRow label="인플루언서 수정">
                {formatEventTime(post.groupBuy.editedAfterHideAt)} ·{" "}
                <PanelLink to="/group-buy" isNewTab>
                  공구 관리에서 보기
                </PanelLink>
              </KvRow>
            )}
            {status === "PUBLISHED" && suspension?.resolvedAt && (
              <KvRow label="다시 노출">
                {formatHandled(
                  suspension.resolvedAt,
                  suspension.resolvedByName
                )}
              </KvRow>
            )}
            {suspension && (
              <>
                <KvRow label="노출 중지">
                  {formatHandled(
                    suspension.suspendedAt,
                    suspension.suspendedByName
                  )}
                </KvRow>
                <KvRow label="중지 사유">{suspension.reasonLabel ?? "–"}</KvRow>
              </>
            )}
            {reports.length > 0 && (
              <KvRow label={reportTitle}>
                <ReasonCounts reports={reports} />
              </KvRow>
            )}
          </KvList>
        )}

        {post.groupBuy && (
          <Section title="공구">
            <KvList>
              <KvRow label="공구명">
                <PanelLink
                  to={`/group-buy/${post.groupBuy.groupBuyId}`}
                  isNewTab
                >
                  {post.groupBuy.groupBuyName}
                </PanelLink>
              </KvRow>
              <KvRow label="브랜드">
                <PanelLink
                  to={`/market/list/${post.groupBuy.brandId}`}
                  isNewTab
                >
                  {post.groupBuy.brandName}
                </PanelLink>
              </KvRow>
              <KvRow label="상태">{post.groupBuy.statusLabel}</KvRow>
              <KvRow label="주문">
                {post.groupBuy.orderCount.toLocaleString()}건
              </KvRow>
            </KvList>
          </Section>
        )}

        <Section title="참고">
          <KvList>
            <KvRow label="본 횟수">
              {(metrics?.impressions ?? 0).toLocaleString()}회
            </KvRow>
            <KvRow label="좋아요">
              {(metrics?.likes ?? 0).toLocaleString()}개
            </KvRow>
            <KvRow label="이 쇼룸">
              노출 중지 {(author?.suspensionCount ?? 0).toLocaleString()}회 ·
              삭제 {(author?.sanctionDeleteCount ?? 0).toLocaleString()}회
            </KvRow>
          </KvList>
        </Section>
      </div>

      {isTask && !isTaskView && (
        <PanelActions>
          <button
            type="button"
            className={PANEL_BTN_PRIMARY}
            onClick={onShowTask}
          >
            {status === "REPORTED" ? "신고 보기" : "이의 신청 보기"}
          </button>
        </PanelActions>
      )}
      {isTask && isTaskView && (
        <PanelActions>
          <button
            type="button"
            className={PANEL_BTN}
            onClick={() =>
              setDialog(status === "REPORTED" ? "closeReports" : "reject")
            }
          >
            {status === "REPORTED" ? "신고 종료" : "반려"}
          </button>
          <button
            type="button"
            className={PANEL_BTN_PRIMARY}
            onClick={() =>
              setDialog(status === "REPORTED" ? "suspend" : "approve")
            }
          >
            {status === "REPORTED" ? "노출 중지" : "승인"}
          </button>
        </PanelActions>
      )}
      {status === "PUBLISHED" && (
        <PanelActions>
          <button
            type="button"
            className={PANEL_BTN}
            onClick={() => setDialog("suspend")}
          >
            노출 중지
          </button>
        </PanelActions>
      )}
      {/* 공구 게시물은 공구 관리에서 고친 내용을 보고 다시 노출한다 */}
      {status === "SUSPENDED" && !post.groupBuy && (
        <PanelActions>
          <button
            type="button"
            className={PANEL_BTN}
            disabled={restore.isPending}
            onClick={restore.run}
          >
            다시 노출
          </button>
        </PanelActions>
      )}

      {dialog === "history" && (
        <PostHistoryDialog post={post} onClose={() => setDialog(null)} />
      )}
      {dialog && dialog !== "history" && (
        <PostActionDialog
          kind={dialog}
          post={post}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            onDone(post.postId);
          }}
        />
      )}
    </>
  );
}
