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
import { DEV_MOCK_ENABLED } from "@/common/utils/devMock";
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
  isSplitConsentServer,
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
  useRegisterTermsDocument,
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
  nextVersionNumber,
  versionError,
} from "@/features/terms/utils/termsVersion";
import { useDeferredValue, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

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
            canWriteReason={!!list.data && isSplitConsentServer(list.data)}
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
  canWriteReason: boolean;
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
        canWriteReason={props.canWriteReason}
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
      canRegister={
        !row.isRegisterBlocked && (detail?.canRegisterNewVersion ?? true)
      }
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

  // 시행일 최신순이라 첫 줄이 가장 최근 버전이다
  const index = Math.max(
    0,
    versions.findIndex((item) => item.versionId === versionParam)
  );
  const selected = versions.at(index);
  const previous = versions.at(index + 1);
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
      title={canRegister ? undefined : "준비 중"}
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
            {canRegister
              ? "등록된 버전이 없습니다"
              : "등록된 버전이 없습니다. 이 문서의 등록은 준비 중입니다."}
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
          tab={isDiffOpen ? "diff" : "body"}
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
          isUnfavorable={current.data?.unfavorableChange ?? false}
          onSelect={onSelectVersion}
        />
        <PanelActions>
          {selected.status === "SCHEDULED" && (
            <button
              type="button"
              className={PANEL_BTN}
              disabled={!DEV_MOCK_ENABLED}
              title={DEV_MOCK_ENABLED ? undefined : "준비 중"}
              onClick={() => setIsCanceling(true)}
            >
              등록 취소
            </button>
          )}
          {registerButton("새 버전 등록")}
        </PanelActions>
      </PanelSide>
      {isCanceling && (
        <CancelRegistrationDialog
          name={row.name}
          target={row.target}
          version={selected}
          previous={previous}
          isSubmitting={cancel.isPending}
          onClose={() => setIsCanceling(false)}
          onConfirm={() =>
            cancel.mutate(undefined, {
              onSuccess: () => {
                setIsCanceling(false);
                toast.success("등록을 취소했습니다");
              },
            })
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
  /** 서버가 개정 사유를 받는가 */
  canWriteReason: boolean;
  onChange: (draft: TermsDraft | null) => void;
  onRegistered: () => void;
}) {
  const { row, versions, draft, canWriteReason, onChange, onRegistered } =
    props;
  const isRevision = versions.length > 0;
  const hasReason = isRevision && needsReason(row);
  const revisionReason = draft.revisionReason.trim();
  const [tab, setTab] = useState<"body" | "diff">("diff");
  const [dialog, setDialog] = useState<"register" | "discard" | null>(null);

  const before = useGetTermsVersion(
    row.item?.documentId,
    versions[0]?.versionId
  );
  const preview = usePreviewTermsContent();
  const registerDocument = useRegisterTermsDocument();
  const registerVersion = useRegisterTermsVersion();
  const isSubmitting = registerDocument.isPending || registerVersion.isPending;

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
    !(hasReason && canWriteReason && revisionReason === "") &&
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
          "저장할 수 없는 부분을 지웠습니다. 본문을 다시 확인해 주세요"
        );
        return;
      }
      setDialog("register");
    } catch {
      // 공용 알림이 이유를 띄운다
    }
  };

  const handleRegister = async () => {
    const common = { effectiveDate: draft.effectiveDate, content: draft.html };
    try {
      if (row.item) {
        await registerVersion.mutateAsync({
          documentId: row.item.documentId,
          data: {
            ...common,
            versionNumber: draft.versionNumber,
            unfavorableChange: draft.isUnfavorable,
            // 받지 않는 서버는 칸이 잠겨 있어 보낼 글이 없다
            ...(hasReason && canWriteReason ? { revisionReason } : {}),
          },
        });
      } else {
        await registerDocument.mutateAsync({
          ...common,
          name: row.name,
          type: row.type,
          target: row.target,
        });
      }
    } catch {
      return; // 창과 쓰던 글을 그대로 둔다. 이유는 공용 알림이 띄운다
    }
    // 서버는 소비자에게만 알린다(AJ-7)
    const isNotified =
      isRevision && (row.target === "USER" || row.target === "ALL");
    toast.success(isNotified ? "등록하고 알림을 보냈습니다" : "등록했습니다");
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
          canWriteReason={canWriteReason}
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
          isSubmitting={isSubmitting}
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
