import { ActionDialog } from "@/common/components/Dialog/ActionDialog";
import {
  SelectField,
  TextField,
} from "@/features/contract/components/shared/ReasonFields";
import {
  DECISION_MAX,
  HIDE_REASON_OPTIONS,
  REJECT_REASON_OPTIONS,
  WITHDRAW_OPTIONS,
} from "@/features/groupBuy/constants/params";
import type {
  OpenRejectBody,
  PostHideBody,
  PostHideReason,
  PostRejectReason,
  SuspensionWithdrawBody,
  SuspensionWithdrawReason,
} from "@/features/groupBuy/types";
import {
  count,
  hasOpened,
  orderCount,
  type Detail,
} from "@/features/groupBuy/utils/view";
import { parseServerDateTime } from "@/common/utils/formatDate";
import { objectParticle } from "@/common/utils/particle";
import { monthDayTime } from "@/features/contract/utils/datetime";
import { useState, type ReactNode } from "react";

export interface GroupBuyDialogProps {
  detail: Detail;
  isSubmitting: boolean;
  onClose: () => void;
}

const ResultNote = (props: { children: ReactNode }) => (
  <p className="mt-3 break-keep text-[12px] leading-[18px] text-sz-n-600">
    {props.children}
  </p>
);

/** 「글로우 세럼 공구를」 */
const TitleObject = ({ detail }: { detail: Detail }) => (
  <>
    <b>{detail.groupBuy.title}</b>
    {objectParticle(detail.groupBuy.title)}
  </>
);

/** 중단하면 생기는 일 — 중단 승인 · 중단 집행 · 바로 중단이 같다 */
export function SuspendResult({ detail }: { detail: Detail }) {
  if (!hasOpened(detail)) {
    return (
      <ResultNote>
        공구가 열리지 않고 게시물이 내려갑니다. 다시 열 수 없습니다.
      </ResultNote>
    );
  }
  const orders = orderCount(detail);
  return (
    <ResultNote>
      신규 주문이 바로 막히고 게시물이 내려갑니다. 다시 열 수 없습니다. 접수된
      주문{orders !== null && <b> {count(orders)}건</b>}은 브랜드가 배송하고
      환불하며, 리워드는 중단 전 정상 주문만큼 정산됩니다.
    </ResultNote>
  );
}

/** 시작 시각이 지났거나 지금 열리는 승인만 확인한다 — 시작 전 승인은 창 없이 바로 된다 */
export function OpenApproveDialog(
  props: GroupBuyDialogProps & { onConfirm: () => void }
) {
  const { detail, ...rest } = props;
  return (
    <ActionDialog title="오픈 승인" confirmLabel="오픈 승인" {...rest}>
      <p>
        <TitleObject detail={detail} /> 승인합니다. 시작 시각(
        {monthDayTime(detail.timeline.startAt)})이 지나 바로 판매가 시작됩니다.
        종료일은 바뀌지 않습니다.
      </p>
    </ActionDialog>
  );
}

export function OpenRejectDialog(
  props: GroupBuyDialogProps & { onConfirm: (body: OpenRejectBody) => void }
) {
  const { detail, isSubmitting, onClose, onConfirm } = props;
  const [reason, setReason] = useState<PostRejectReason | "">("");
  const [text, setText] = useState("");
  const { startAt, startOverdue } = detail.timeline;
  return (
    <ActionDialog
      title="오픈 승인 반려"
      confirmLabel="오픈 승인 반려"
      isDanger
      canConfirm={!!reason && !!text.trim()}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() =>
        reason && onConfirm({ reasonCode: reason, detail: text.trim() })
      }
    >
      <p>
        <b>{detail.groupBuy.title}</b>의 게시물을 인플루언서에게 돌려보냅니다.
      </p>
      <SelectField
        id="open-reject-reason"
        label="반려 사유"
        value={reason}
        options={REJECT_REASON_OPTIONS}
        onChange={setReason}
      />
      <TextField
        id="open-reject-text"
        label="인플루언서에게 보낼 설명"
        placeholder="고칠 문장을 적어 주면 한 번에 완료됩니다."
        value={text}
        maxLength={DECISION_MAX}
        onChange={setText}
      />
      {!startOverdue && (
        <ResultNote>
          시작일(<b>{parseServerDateTime(startAt).format("MM.DD")}</b>) 전에
          다시 등록하고 승인받아야 예정대로 열립니다.
        </ResultNote>
      )}
    </ActionDialog>
  );
}

export function HidePostDialog(
  props: GroupBuyDialogProps & {
    /** 고친 글을 읽고도 중지를 이어 가는 창 — 제목과 첫 문장만 다르다 */
    isKeeping?: boolean;
    onConfirm: (body: PostHideBody) => void;
  }
) {
  const { detail, isKeeping, isSubmitting, onClose, onConfirm } = props;
  const title = isKeeping ? "노출 중지 유지" : "게시물 노출 중지";
  const [reason, setReason] = useState<PostHideReason | "">("");
  const [text, setText] = useState("");
  // 창을 열 때 읽던 본문의 판 — 그사이 새로 받아도 바꾸지 않는다
  const [observedRevisionNo] = useState(detail.post.latestRevisionNo);
  return (
    <ActionDialog
      title={title}
      confirmLabel={title}
      isDanger
      canConfirm={!!reason && !!text.trim()}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() =>
        reason &&
        onConfirm({
          reasonCode: reason,
          detail: text.trim(),
          observedRevisionNo,
        })
      }
    >
      <p>
        <b>{detail.groupBuy.title}</b>의 게시물을{" "}
        {isKeeping
          ? "계속 소비자 화면에서 내려 둡니다."
          : "소비자 화면에서 내립니다."}{" "}
        이미 들어온 주문은 그대로 배송합니다.
      </p>
      <SelectField
        id="hide-reason"
        label="사유"
        value={reason}
        options={HIDE_REASON_OPTIONS}
        onChange={setReason}
      />
      <TextField
        id="hide-text"
        label="인플루언서에게 보낼 설명"
        placeholder="무엇을 고치면 다시 노출되는지 적습니다."
        value={text}
        maxLength={DECISION_MAX}
        onChange={setText}
      />
      <ResultNote>
        새 소비자가 볼 수 없어 판매가 거의 멈춥니다. 인플루언서가 고친 뒤 [다시
        노출]을 눌러야 풀립니다.
      </ResultNote>
    </ActionDialog>
  );
}

export function WithdrawDialog(
  props: GroupBuyDialogProps & {
    onConfirm: (body: SuspensionWithdrawBody) => void;
  }
) {
  const { detail, isSubmitting, onClose, onConfirm } = props;
  const [reason, setReason] = useState<SuspensionWithdrawReason | "">("");
  const [text, setText] = useState("");
  return (
    <ActionDialog
      title="중단 철회"
      confirmLabel="중단 철회"
      canConfirm={!!reason && !!text.trim()}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() =>
        reason && onConfirm({ reasonCode: reason, detail: text.trim() })
      }
    >
      <p>
        <b>{detail.groupBuy.title}</b>의 중단 예정을 거두고 계속 판매합니다.
      </p>
      <SelectField
        id="withdraw-reason"
        label="철회 사유"
        value={reason}
        options={WITHDRAW_OPTIONS}
        onChange={setReason}
      />
      <TextField
        id="withdraw-text"
        label="브랜드와 인플루언서에게 보낼 설명"
        placeholder="무엇을 확인했는지 적습니다."
        value={text}
        maxLength={DECISION_MAX}
        onChange={setText}
      />
      <ResultNote>
        같은 사유로 다시 중단하려면 중단 예고부터 다시 보내야 합니다.
      </ResultNote>
    </ActionDialog>
  );
}

/** 글 한 칸만 적는 결정 — 중단 집행 · 요청 승인 · 요청 반려 */
export function NoteDialog(
  props: GroupBuyDialogProps & {
    kind: "execute" | "approveRequest" | "rejectRequest";
    onConfirm: (note: string) => void;
  }
) {
  const { detail, kind, isSubmitting, onClose, onConfirm } = props;
  const [text, setText] = useState("");
  const isSuspend = detail.activeRequest?.type === "SUSPEND";
  const orders = orderCount(detail);

  const copy = {
    execute: {
      title: "중단 집행",
      confirmLabel: "중단 집행",
      isDanger: true,
      lead: " 지금 중단합니다.",
      label: "브랜드와 인플루언서에게 보낼 판정 사유",
      placeholder: "의견을 어떻게 판단했는지 적습니다.",
      result: <SuspendResult detail={detail} />,
    },
    approveRequest: isSuspend
      ? {
          title: "중단 승인",
          confirmLabel: "중단 승인",
          isDanger: true,
          lead: " 중단합니다.",
          label: "브랜드와 인플루언서에게 보낼 결정 사유",
          placeholder: "중단하는 사유와 접수된 주문의 처리 방법을 적습니다.",
          result: <SuspendResult detail={detail} />,
        }
      : {
          title: "조기 마감 승인",
          confirmLabel: "조기 마감 승인",
          isDanger: false,
          lead: " 지금 종료합니다.",
          label: "브랜드와 인플루언서에게 보낼 결정 사유",
          placeholder: "끝내는 사유를 적습니다.",
          result: (
            <ResultNote>
              게시물이 내려가고 다시 열 수 없습니다. 접수된 주문
              {orders !== null && <b> {count(orders)}건</b>}은 취소되지 않고
              그대로 배송 · 정산됩니다.
            </ResultNote>
          ),
        },
    rejectRequest: {
      title: isSuspend ? "중단 요청 반려" : "조기 마감 요청 반려",
      confirmLabel: "요청 반려",
      isDanger: false,
      lead: hasOpened(detail)
        ? ` ${parseServerDateTime(detail.timeline.endAt).format("MM.DD")}까지 계속 판매합니다.`
        : ` ${parseServerDateTime(detail.timeline.startAt).format("MM.DD")}에 예정대로 엽니다.`,
      label: "요청한 쪽에 보낼 사유",
      placeholder: "다시 요청할 수 있는 조건을 함께 적습니다.",
      result: null,
    },
  }[kind];

  return (
    <ActionDialog
      title={copy.title}
      confirmLabel={copy.confirmLabel}
      isDanger={copy.isDanger}
      canConfirm={!!text.trim()}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() => onConfirm(text.trim())}
    >
      <p>
        <TitleObject detail={detail} />
        {copy.lead}
      </p>
      <TextField
        id={`${kind}-text`}
        label={copy.label}
        placeholder={copy.placeholder}
        value={text}
        maxLength={DECISION_MAX}
        onChange={setText}
      />
      {copy.result}
    </ActionDialog>
  );
}
