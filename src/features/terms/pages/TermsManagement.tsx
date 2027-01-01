import { PageTitleBar } from "@/common/components/Panel/PageTitleBar";
import { PanelActions, PanelSide } from "@/common/components/Panel/PanelSide";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import {
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import { useUnsavedText } from "@/common/hooks/useUnsavedText";
import toast from "@/common/lib/toast";
import {
  TERMS_HEADER_BUTTON_CLASS,
  TermsBody,
  TermsBodyHeader,
  TermsDiffView,
} from "@/features/terms/components/TermsBody/TermsBody";
import {
  CancelRegistrationDialog,
  DiscardDraftDialog,
  RegisterDialog,
} from "@/features/terms/components/TermsDialogs/TermsDialogs";
import TermsDocumentList from "@/features/terms/components/TermsDocumentList/TermsDocumentList";
import {
  TermsBodyEditor,
  TermsPasteBox,
} from "@/features/terms/components/TermsEditor/TermsBodyEditor";
import TermsRegisterForm, {
  type BodyDateIssue,
} from "@/features/terms/components/TermsEditor/TermsRegisterForm";
import TermsVersions from "@/features/terms/components/TermsVersions/TermsVersions";
import {
  needsReason,
  toDocumentRows,
  type TermsDocumentRow,
} from "@/features/terms/constants/documents";
import {
  useCancelTermsVersion,
  useGetTermsDocuments,
  useGetTermsList,
  useGetTermsVersion,
  usePreviewTermsContent,
  useRegisterTermsVersion,
} from "@/features/terms/hooks/useTermsQueries";
import type { TermsDraft } from "@/features/terms/types/draft";
import type { TermsDocumentDetail } from "@/features/terms/types/terms";
import {
  dotDate,
  findBodyDate,
  replaceBodyDate,
} from "@/features/terms/utils/termsDate";
import { diffTerms } from "@/features/terms/utils/termsDiff";
import { toTermsLines, toViewHtml } from "@/features/terms/utils/termsHtml";
import {
  activeVersions,
  nextVersionNumber,
  versionError,
} from "@/features/terms/utils/termsVersion";
import { useDeferredValue, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

/** 가입 화면이 읽는 문서는 본문이 없으면 무엇이 비는지 적는다 */
const EMPTY_TEXT: Record<string, string> = {
  "consumer-ad": "소비자 앱 가입 화면의 [보기]에 보여 줄 본문이 없습니다",
};
const NO_ROWS: Array<TermsDocumentRow> = [];

/** 가장 최근에 등록한 버전이 있는 문서 — 처음 열 때 보인다 */
function latestRowId(
  rows: Array<TermsDocumentRow>,
  byId: Map<number, TermsDocumentDetail>
) {
  let latest = { id: rows[0]?.id ?? null, at: "" };
  rows.forEach((row) => {
    const versions = row.item && byId.get(row.item.documentId)?.versions;
    versions?.forEach(({ registeredAt }) => {
      if (registeredAt > latest.at) latest = { id: row.id, at: registeredAt };
    });
  });
  return latest.id;
}

/**
 * 약관·정책 관리(ui-admin-10 rev.10) — 문서 8개 · 본문/바뀐 곳 · 버전을 한 화면에 둔다.
 * 등록한 본문은 고칠 수 없고(동의 기록이 버전을 참조한다) 새 버전 등록만 있다.
 */
export default function TermsManagement() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [drafts, setDrafts] = useState<Record<string, TermsDraft>>({});
  useUnsavedText(Object.values(drafts).some((draft) => draft.html !== ""));

  const list = useGetTermsList();
  const rows = useMemo(
    () => (list.data ? toDocumentRows(list.data) : NO_ROWS),
    [list.data]
  );
  const details = useGetTermsDocuments(
    rows.flatMap((row) => (row.item ? [row.item.documentId] : []))
  );

  const isLoading = list.isPending || details.isPending;
  const isError = list.isError || details.isError;
  const docParam = searchParams.get("doc");
  const selectedId = rows.some((row) => row.id === docParam)
    ? docParam
    : latestRowId(rows, details.byId);
  const row = rows.find((item) => item.id === selectedId);

  const select = (doc: string, version?: number) => {
    const next = new URLSearchParams({ doc });
    if (version) next.set("ver", String(version));
    setSearchParams(next, { replace: true });
  };
  const setDraft = (id: string, draft: TermsDraft | null) =>
    setDrafts((current) => {
      const next = { ...current };
      if (draft) next[id] = draft;
      else delete next[id];
      return next;
    });

  return (
    <>
      <PageTitleBar title="약관·정책 관리" />
      {isLoading || isError || !row ? (
        <SplitPanel layout="single">
          <PanelMain>
            {isError ? (
              <PanelEmpty
                title="약관을 불러오지 못했습니다"
                action={
                  <button
                    type="button"
                    className={PANEL_BTN}
                    onClick={() =>
                      list.isError ? void list.refetch() : details.refetch()
                    }
                  >
                    다시 불러오기
                  </button>
                }
              />
            ) : (
              <PanelEmpty>불러오는 중…</PanelEmpty>
            )}
          </PanelMain>
        </SplitPanel>
      ) : (
        <SplitPanel layout="three">
          <PanelMain>
            <TermsDocumentList
              rows={rows}
              detailById={details.byId}
              selectedId={row.id}
              draftIds={new Set(Object.keys(drafts))}
              onSelect={select}
            />
          </PanelMain>
          <DocumentPane
            key={row.id}
            row={row}
            detail={
              row.item ? details.byId.get(row.item.documentId) : undefined
            }
            versionParam={Number(searchParams.get("ver"))}
            draft={drafts[row.id]}
            onDraftChange={(draft) => setDraft(row.id, draft)}
            onSelectVersion={(versionId) => select(row.id, versionId)}
          />
        </SplitPanel>
      )}
    </>
  );
}

/** 고른 문서의 가운데 · 오른쪽 칸. 쓰던 새 버전이 있으면 그 화면을 연다 */
function DocumentPane(props: {
  row: TermsDocumentRow;
  detail: TermsDocumentDetail | undefined;
  versionParam: number;
  draft: TermsDraft | undefined;
  onDraftChange: (draft: TermsDraft | null) => void;
  onSelectVersion: (versionId?: number) => void;
}) {
  const { row, detail, draft, onDraftChange, onSelectVersion } = props;
  const versions = useMemo(() => detail?.versions ?? [], [detail]);

  if (draft) {
    return (
      <DraftPane
        row={row}
        versions={versions}
        draft={draft}
        onChange={onDraftChange}
        onRegistered={() => {
          onDraftChange(null);
          onSelectVersion();
        }}
      />
    );
  }
  return (
    <VersionPane
      row={row}
      versions={versions}
      canRegister={detail?.canRegisterNewVersion ?? false}
      versionParam={props.versionParam}
      onSelectVersion={onSelectVersion}
      onStart={() =>
        onDraftChange({
          html: "",
          revision: 0,
          versionNumber: nextVersionNumber(versions),
          isUnfavorable: false,
          effectiveDate: "",
          revisionReason: "",
        })
      }
    />
  );
}

function VersionPane(props: {
  row: TermsDocumentRow;
  versions: TermsDocumentDetail["versions"];
  canRegister: boolean;
  versionParam: number;
  onSelectVersion: (versionId: number) => void;
  onStart: () => void;
}) {
  const { row, versions, canRegister, versionParam, onSelectVersion, onStart } =
    props;
  const [tab, setTab] = useState<"body" | "diff">("body");
  const [isCanceling, setIsCanceling] = useState(false);

  // 시행일 최신순이라 첫 줄이 가장 최근 버전이다. 등록을 취소한 버전은 눌렀을 때만 연다
  const selected =
    versions.find((item) => item.versionId === versionParam) ??
    activeVersions(versions).at(0);
  const previous =
    selected &&
    activeVersions(versions.slice(versions.indexOf(selected) + 1)).at(0);
  const documentId = row.item?.documentId;
  const current = useGetTermsVersion(documentId, selected?.versionId);
  const before = useGetTermsVersion(documentId, previous?.versionId);
  const cancel = useCancelTermsVersion();

  const html = useMemo(
    () =>
      current.data &&
      toViewHtml(current.data.content, current.data.contentFormat, row.type),
    [current.data, row.type]
  );
  const diff = useMemo(() => {
    if (html === undefined || !before.data) return null;
    const beforeHtml = toViewHtml(
      before.data.content,
      before.data.contentFormat,
      row.type
    );
    return diffTerms(toTermsLines(beforeHtml), toTermsLines(html), row.type);
  }, [html, before.data, row.type]);

  const registerButton = (label: string) => (
    <button
      type="button"
      className={PANEL_BTN_PRIMARY}
      disabled={!canRegister}
      onClick={onStart}
    >
      {label}
    </button>
  );

  if (!selected) {
    return (
      <>
        <PanelMain hasLeftLine>
          <TermsBodyHeader name={row.name} />
          <PanelEmpty>
            {EMPTY_TEXT[row.id] ?? "등록된 버전이 없습니다"}
          </PanelEmpty>
        </PanelMain>
        <PanelSide>
          <div className="flex-1" />
          <PanelActions>{registerButton("첫 버전 등록")}</PanelActions>
        </PanelSide>
      </>
    );
  }

  const isDiffOpen = tab === "diff" && diff !== null;
  return (
    <>
      <PanelMain hasLeftLine>
        <TermsBodyHeader
          name={row.name}
          sub={selected.version}
          // 첫 버전은 견줄 앞 버전이 없어 탭도 없다
          tab={previous && (isDiffOpen ? "diff" : "body")}
          diffCount={diff?.count}
          onTabChange={setTab}
        />
        {html === undefined ? (
          <PanelEmpty>
            {current.isError ? "본문을 불러오지 못했습니다" : "불러오는 중…"}
          </PanelEmpty>
        ) : isDiffOpen ? (
          <TermsDiffView key={`diff-${selected.versionId}`} diff={diff} />
        ) : (
          <TermsBody key={selected.versionId} html={html} />
        )}
      </PanelMain>
      <PanelSide>
        <TermsVersions
          versions={versions}
          selectedId={selected.versionId}
          detail={current.data}
          onSelect={onSelectVersion}
        />
        <PanelActions>
          {selected.status === "SCHEDULED" && (
            <button
              type="button"
              className={PANEL_BTN}
              onClick={() => setIsCanceling(true)}
            >
              등록 취소
            </button>
          )}
          {registerButton("새 버전 등록")}
        </PanelActions>
      </PanelSide>
      {isCanceling && documentId !== undefined && (
        <CancelRegistrationDialog
          name={row.name}
          target={row.target}
          version={selected}
          previous={previous}
          isSubmitting={cancel.isPending}
          onClose={() => setIsCanceling(false)}
          onConfirm={() =>
            cancel.mutate(
              { documentId, versionId: selected.versionId },
              {
                onSuccess: () => {
                  setIsCanceling(false);
                  toast.success("등록을 취소했습니다.");
                },
              }
            )
          }
        />
      )}
    </>
  );
}

/** 본문에 적힌 시행일이 비었거나 고른 날짜와 다르면 등록할 수 없다 */
function findDateIssue(
  bodyDate: string | null,
  effectiveDate: string
): BodyDateIssue | null {
  if (bodyDate === "") {
    return {
      text: "본문의 시행일이 비어 있습니다",
      fixLabel: effectiveDate ? "본문에 넣기" : undefined,
    };
  }
  if (bodyDate && effectiveDate && bodyDate !== effectiveDate) {
    return {
      text: `본문에는 ${dotDate(bodyDate)}로 적혀 있습니다`,
      fixLabel: "본문 날짜 바꾸기",
    };
  }
  return null;
}

function DraftPane(props: {
  row: TermsDocumentRow;
  versions: TermsDocumentDetail["versions"];
  draft: TermsDraft;
  onChange: (draft: TermsDraft | null) => void;
  onRegistered: () => void;
}) {
  const { row, versions, draft, onChange, onRegistered } = props;
  const active = activeVersions(versions);
  const isRevision = active.length > 0;
  const hasReason = isRevision && needsReason(row);
  const revisionReason = draft.revisionReason.trim();
  const [tab, setTab] = useState<"body" | "diff">("diff");
  const [dialog, setDialog] = useState<"register" | "discard" | null>(null);

  const before = useGetTermsVersion(
    row.item?.documentId,
    active.at(0)?.versionId
  );
  const preview = usePreviewTermsContent();
  const registerVersion = useRegisterTermsVersion();

  // 글자를 칠 때마다 긴 본문을 다시 비교하느라 입력이 밀리지 않게 한 박자 늦춘다
  const deferredHtml = useDeferredValue(draft.html);
  const lines = useMemo(() => toTermsLines(deferredHtml), [deferredHtml]);
  const beforeLines = useMemo(
    () =>
      before.data &&
      toTermsLines(
        toViewHtml(before.data.content, before.data.contentFormat, row.type)
      ),
    [before.data, row.type]
  );
  const diff = useMemo(
    () =>
      beforeLines && lines.length > 0
        ? diffTerms(beforeLines, lines, row.type)
        : null,
    [beforeLines, lines, row.type]
  );

  const patch = (next: Partial<TermsDraft>) => onChange({ ...draft, ...next });
  const replaceHtml = (html: string) =>
    patch({ html, revision: draft.revision + 1 });

  const dateIssue = draft.html
    ? findDateIssue(findBodyDate(lines), draft.effectiveDate)
    : null;
  const canRegister =
    draft.html !== "" &&
    draft.effectiveDate !== "" &&
    dateIssue === null &&
    !(hasReason && revisionReason === "") &&
    draft.versionNumber !== "" &&
    versionError(draft.versionNumber, versions) === null;

  /** 서버가 정리한 본문이 화면과 같은지 먼저 본다 — 등록한 뒤에는 고칠 수 없다 */
  const handleRegisterClick = async () => {
    try {
      const { content } = await preview.mutateAsync(draft.html);
      if (
        JSON.stringify(toTermsLines(content)) !==
        JSON.stringify(toTermsLines(draft.html))
      ) {
        replaceHtml(content);
        setTab("body");
        toast.info(
          "저장할 수 없는 부분을 지웠습니다. 본문을 다시 확인해 주세요."
        );
        return;
      }
      setDialog("register");
    } catch {
      // 공용 알림이 이유를 띄운다
    }
  };

  const handleRegister = async () => {
    if (!row.item) return;
    try {
      await registerVersion.mutateAsync({
        documentId: row.item.documentId,
        data: {
          versionNumber: draft.versionNumber,
          effectiveDate: draft.effectiveDate,
          content: draft.html,
          ...(isRevision ? { unfavorableChange: draft.isUnfavorable } : {}),
          ...(hasReason ? { revisionReason } : {}),
        },
      });
    } catch {
      return; // 창과 쓰던 글을 그대로 둔다. 이유는 공용 알림이 띄운다
    }
    toast.success(isRevision ? "등록하고 알림을 보냈습니다." : "등록했습니다.");
    onRegistered();
  };

  const isDiffOpen = tab === "diff" && diff !== null;
  return (
    <>
      <PanelMain hasLeftLine>
        <TermsBodyHeader
          name={row.name}
          sub={isRevision ? "새 버전" : "첫 버전"}
          tab={draft.html ? (isDiffOpen ? "diff" : "body") : undefined}
          diffCount={diff?.count}
          onTabChange={setTab}
        >
          {draft.html && (
            <button
              type="button"
              className={TERMS_HEADER_BUTTON_CLASS}
              onClick={() => {
                replaceHtml("");
                setTab("diff");
              }}
            >
              다시 붙여 넣기
            </button>
          )}
        </TermsBodyHeader>
        {!draft.html ? (
          <TermsPasteBox type={row.type} onPaste={replaceHtml} />
        ) : isDiffOpen ? (
          <TermsDiffView diff={diff} />
        ) : (
          <TermsBodyEditor
            key={draft.revision}
            html={draft.html}
            type={row.type}
            onChange={(html) => patch({ html })}
          />
        )}
      </PanelMain>
      <PanelSide>
        <TermsRegisterForm
          draft={draft}
          versions={versions}
          hasReason={hasReason}
          dateIssue={dateIssue}
          onChange={patch}
          onFixDate={() =>
            replaceHtml(replaceBodyDate(draft.html, draft.effectiveDate))
          }
        />
        <PanelActions>
          <button
            type="button"
            className={PANEL_BTN}
            onClick={() => (draft.html ? setDialog("discard") : onChange(null))}
          >
            작성 취소
          </button>
          <button
            type="button"
            className={PANEL_BTN_PRIMARY}
            disabled={!canRegister || preview.isPending}
            onClick={handleRegisterClick}
          >
            등록
          </button>
        </PanelActions>
      </PanelSide>
      {dialog === "register" && (
        <RegisterDialog
          name={row.name}
          target={row.target}
          draft={draft}
          isRevision={isRevision}
          isSubmitting={registerVersion.isPending}
          onClose={() => setDialog(null)}
          onConfirm={handleRegister}
        />
      )}
      {dialog === "discard" && (
        <DiscardDraftDialog
          onClose={() => setDialog(null)}
          onConfirm={() => onChange(null)}
        />
      )}
    </>
  );
}
