import { ModalShell } from "@/common/components/ModalShell/ModalShell";
import { PANEL_BTN } from "@/common/components/Panel/panelStyle";
import { ReportList } from "@/features/post/components/PostSide";
import { DELETE_REASON_LABEL } from "@/features/post/constants/params";
import type { AdminPostDetail } from "@/features/post/types";
import { formatClause, formatHandled } from "@/features/post/utils/postText";

interface HistoryRecord {
  title: string;
  text: string;
  at: string | null;
  by: string | null;
}

/** 처리한 내용을 시간 순으로 — 노출 중지 · 이의 신청 · 결과 · 신고 종료 · 삭제 */
function getRecords(post: AdminPostDetail): Array<HistoryRecord> {
  const records: Array<HistoryRecord> = [];
  (post.suspensions ?? []).forEach((item) => {
    records.push({
      title: "노출 중지",
      text: [
        [item.reasonLabel, formatClause(item.policyRef)]
          .filter(Boolean)
          .join(" · "),
        item.reasonDetail,
      ]
        .filter(Boolean)
        .join("\n"),
      at: item.suspendedAt,
      by: item.suspendedByName,
    });
    if (item.resolution === "CANCELED_BY_ADMIN") {
      records.push({
        title: "다시 노출",
        text: "",
        at: item.resolvedAt,
        by: item.resolvedByName,
      });
    }
  });
  const hidden = post.groupBuy?.hidden;
  if (hidden) {
    records.push({
      title: "노출 중지",
      text: [hidden.reasonLabel, hidden.reasonDetail]
        .filter(Boolean)
        .join("\n"),
      at: hidden.hiddenAt,
      by: hidden.hiddenByName,
    });
  }
  const { appeal } = post;
  if (appeal) {
    records.push({
      title: "이의 신청",
      text: appeal.content ?? "",
      at: appeal.submittedAt,
      by: post.author?.showroomName ?? null,
    });
    if (appeal.status !== "PENDING") {
      records.push({
        title:
          appeal.status === "APPROVED" ? "이의 신청 승인" : "이의 신청 반려",
        text: appeal.reviewComment ?? "",
        at: appeal.reviewedAt,
        by: appeal.reviewedByName,
      });
    }
  }
  (post.timeline ?? [])
    .filter((item) => item.type === "REPORTS_CLOSED")
    .forEach((item) =>
      records.push({
        title: "신고 종료",
        text: "",
        at: item.at,
        by: item.actorName,
      })
    );
  // 반려로 지워진 것은 위의 「이의 신청 반려」가 말해 준다
  if (post.deletedAt && post.deleteReason !== "APPEAL_REJECTED") {
    records.push({
      title: "삭제",
      text: post.deleteReason ? DELETE_REASON_LABEL[post.deleteReason] : "",
      at: post.deletedAt,
      by: null,
    });
  }
  return records.sort((a, b) => (a.at ?? "").localeCompare(b.at ?? ""));
}

const HEADING = "mb-2.5 text-[14px] font-semibold leading-[22px] text-sz-n-900";

/** 시안 C2-b — 신고 원문과 처리한 내용 */
export default function PostHistoryDialog(props: {
  post: AdminPostDetail;
  onClose: () => void;
}) {
  const { post, onClose } = props;
  const reports = post.reports?.items ?? [];
  const records = getRecords(post);

  return (
    <ModalShell
      isOpen
      title="처리 기록"
      onClose={onClose}
      footer={
        <button type="button" className={PANEL_BTN} onClick={onClose}>
          닫기
        </button>
      }
    >
      {reports.length > 0 && (
        <section>
          <h3 className={HEADING}>신고 {reports.length.toLocaleString()}건</h3>
          <ReportList reports={reports} />
        </section>
      )}
      {records.length > 0 && (
        <section className="mt-5 border-t border-sz-n-200 pt-[18px] first:mt-0 first:border-t-0 first:pt-0">
          <h3 className={HEADING}>처리</h3>
          <ul className="grid gap-4">
            {records.map((record) => (
              <li key={`${record.title}-${record.at}`}>
                <p className="text-[14px] font-semibold leading-[22px] text-sz-n-900">
                  {record.title}
                </p>
                {record.text && (
                  <p className="whitespace-pre-line break-keep text-[14px] leading-[22px] text-sz-n-900 [overflow-wrap:anywhere]">
                    {record.text}
                  </p>
                )}
                <p className="mt-0.5 text-[12px] leading-[18px] tabular-nums text-sz-n-600">
                  {formatHandled(record.at, record.by)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </ModalShell>
  );
}
