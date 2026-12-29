import { SHIPMENT_NOTE_MAX } from "@/features/order/constants/shipment";
import {
  DialogHint,
  DialogLabel,
  DialogSelect,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import { DueText } from "@/common/components/Panel/DueText";
import { DetailTitleBar } from "@/common/components/Panel/PageTitleBar";
import {
  KvList,
  KvRow,
  PanelActions,
  PanelSection,
  PanelSide,
  PanelSideBody,
} from "@/common/components/Panel/PanelSide";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import {
  LINK_CLASS,
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
  TEXT_OVER,
} from "@/common/components/Panel/panelStyle";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import { NowTitle } from "@/common/components/Panel/StatusBlocks";
import toast from "@/common/lib/toast";
import { formatEventTime } from "@/common/utils/dueText";
import { CarrierOptions } from "@/features/order/components/detail/ShipmentForm";
import { CancelDialog } from "@/features/order/components/dialogs/CancelDialog";
import { PasteInvoiceDialog } from "@/features/order/components/dialogs/PasteInvoiceDialog";
import {
  BrandContactRow,
  DetailPlaceholder,
  MemoPending,
  Note,
} from "@/features/order/components/shared/detailParts";
import { MODAL_INPUT } from "@/features/order/components/shared/filterStyle";
import {
  ORDER_LIST_PATH,
  orderDetailPath,
} from "@/features/order/constants/params";
import type { ExceptionItem } from "@/features/order/exceptionTypes";
import { useNextOrderTask } from "@/features/order/hooks/useNextOrderTask";
import {
  useCancelGroup,
  useRegisterShipment,
} from "@/features/order/hooks/useOrderMutations";
import {
  useOrderTasks,
  useTaskOrders,
  type TaskOrder,
} from "@/features/order/hooks/useOrderTasks";
import type { CancelCommand, DeliveryCarrier } from "@/features/order/types";
import {
  getOrderErrorCode,
  getOrderErrorMessage,
} from "@/features/order/utils/apiError";
import { formatWon } from "@/features/order/utils/format";
import { isShipTask } from "@/features/order/utils/tasks";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

const PASTE_NOTE = "브랜드가 보낸 송장번호로 등록";
const NO_TASKS: Array<ExceptionItem> = [];
/** 취소 창에 이름을 적는 주문 수 — 나머지는 건수로 */
const PREVIEW_COUNT = 5;

/** 송장 등록 실패 이유 — 표 칸에 들어가게 짧게 적는다 */
function invoiceError(error: unknown) {
  switch (getOrderErrorCode(error)) {
    case "INVOICE_FORMAT_INVALID":
      return "형식이 맞지 않음";
    case "INVOICE_DUPLICATE":
      return "다른 주문에 등록된 번호";
    default:
      return getOrderErrorMessage(error) ?? "등록하지 못함";
  }
}

const HEAD =
  "sticky top-0 z-[1] h-9 whitespace-nowrap border-b border-sz-n-200 bg-sz-n-50 px-2.5 text-left text-[12px] font-medium text-sz-n-600 first:pl-5 last:pr-5";
const CELL = "h-[52px] border-b border-sz-n-100 px-2.5 first:pl-5 last:pr-5";
const CHECKBOX = "block size-4 cursor-pointer accent-sz-accent-500";

/** 여러 건 함께 처리(시안 06a C) — 같은 공구 · 같은 기한의 늦은 주문에 송장을 한꺼번에 넣는다 */
export default function OrderBulk() {
  const [search] = useSearchParams();
  const marketId = Number(search.get("marketId"));
  const title = search.get("title") ?? "";
  const dueAt = search.get("dueAt") ?? "";

  const allTasks = useOrderTasks();
  // 목록 · 다음 할 일과 같은 조회를 써서 한 번만 받는다
  const orders = useTaskOrders(allTasks.data ?? NO_TASKS);
  const tasks = (allTasks.data ?? NO_TASKS).filter(
    (task) =>
      isShipTask(task) &&
      task.marketId === marketId &&
      task.dueAt === dueAt &&
      orders.data?.get(task.deliveryGroupId)?.group.groupBuyTitle === title
  );

  if (
    allTasks.isPending ||
    orders.isLoading ||
    allTasks.isError ||
    orders.isError
  ) {
    return (
      <DetailPlaceholder
        title={title}
        listPath={ORDER_LIST_PATH}
        backLabel="주문 목록으로"
        isError={allTasks.isError || orders.isError}
        onRetry={() => Promise.all([allTasks.refetch(), orders.refetch()])}
      />
    );
  }
  return (
    <BulkPanel
      // 다음 묶음으로 넘어가면 앞에서 적던 것을 비운다
      key={search.toString()}
      title={title}
      tasks={tasks}
      orders={orders.data}
    />
  );
}

function BulkPanel(props: {
  title: string;
  tasks: Array<ExceptionItem>;
  orders: Map<number, TaskOrder> | undefined;
}) {
  const { title, tasks, orders } = props;
  const [carrier, setCarrier] = useState<DeliveryCarrier | "">("");
  const [numbers, setNumbers] = useState<Record<number, string>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState<Array<number>>([]);
  const [note, setNote] = useState("");
  const [open, setOpen] = useState<"paste" | "cancel" | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const registerShipment = useRegisterShipment();
  const cancelGroup = useCancelGroup();
  const openNext = useNextOrderTask();

  const invoiceOf = (id: number) => (numbers[id] ?? "").replace(/\D/g, "");
  const filled = tasks.map((task) => invoiceOf(task.deliveryGroupId));
  const problemOf = (id: number) => {
    const invoice = invoiceOf(id);
    if (invoice && filled.filter((value) => value === invoice).length > 1) {
      return "같은 번호가 두 번 있음";
    }
    return errors[id];
  };
  const picked = tasks.filter((task) => checked.includes(task.deliveryGroupId));
  const toRegister = picked.filter((task) => invoiceOf(task.deliveryGroupId));
  const toCancel = picked.filter((task) => !invoiceOf(task.deliveryGroupId));
  const hasProblem = toRegister.some((task) => problemOf(task.deliveryGroupId));

  const amountOf = (task: ExceptionItem) =>
    orders?.get(task.deliveryGroupId)?.group.amount ?? 0;
  const toggle = (id: number, isOn: boolean) =>
    setChecked((ids) =>
      isOn
        ? [...ids.filter((item) => item !== id), id]
        : ids.filter((item) => item !== id)
    );
  const setNumber = (id: number, value: string) => {
    setNumbers((all) => ({ ...all, [id]: value }));
    setErrors((all) => {
      const rest = { ...all };
      delete rest[id];
      return rest;
    });
    toggle(id, value.replace(/\D/g, "") !== "");
  };

  const handleFill = (invoices: Map<number, string>) => {
    setNumbers((all) => ({ ...all, ...Object.fromEntries(invoices) }));
    setErrors({});
    setChecked([...invoices.keys()]);
    if (!note.trim()) setNote(PASTE_NOTE);
    setOpen(null);
  };

  const finish = (doneIds: Array<number>) => {
    setChecked((ids) => ids.filter((id) => !doneIds.includes(id)));
    if (doneIds.length === tasks.length) openNext(doneIds[0]);
  };

  const handleRegister = async () => {
    if (!carrier) return;
    setIsBusy(true);
    const doneIds: Array<number> = [];
    const failed: Record<number, string> = {};
    // 같은 번호를 동시에 보내면 서버가 겹침을 못 가리므로 하나씩 보낸다
    for (const task of toRegister) {
      const id = task.deliveryGroupId;
      try {
        await registerShipment.mutateAsync({
          orderId: task.orderId,
          deliveryGroupId: id,
          body: { carrier, trackingNumber: invoiceOf(id), note: note.trim() },
        });
        doneIds.push(id);
      } catch (error) {
        failed[id] = invoiceError(error);
      }
    }
    setIsBusy(false);
    setErrors(failed);
    const failedCount = Object.keys(failed).length;
    if (doneIds.length > 0) {
      toast.success(`${doneIds.length}건의 송장을 등록했습니다.`);
    }
    if (failedCount > 0) {
      toast.error(
        `${failedCount}건은 등록하지 못했습니다. 번호를 확인해 주세요.`
      );
      setChecked((ids) => ids.filter((id) => !(id in failed)));
    }
    finish(doneIds);
  };

  const handleCancel = async (body: CancelCommand) => {
    setIsBusy(true);
    const doneIds: Array<number> = [];
    for (const task of toCancel) {
      try {
        await cancelGroup.mutateAsync({
          orderId: task.orderId,
          deliveryGroupId: task.deliveryGroupId,
          body,
        });
        doneIds.push(task.deliveryGroupId);
      } catch {
        // 공용 알림이 이유를 띄운다. 취소하지 못한 줄은 고른 채로 남긴다
      }
    }
    setIsBusy(false);
    setOpen(null);
    if (doneIds.length > 0) {
      toast.success(`${doneIds.length}건을 취소했습니다.`);
    }
    finish(doneIds);
  };

  const [first] = tasks;
  const isAllChecked = tasks.length > 0 && picked.length === tasks.length;

  return (
    <>
      <DetailTitleBar
        title={title}
        listPath={ORDER_LIST_PATH}
        backLabel="주문 목록으로"
      >
        <span className="shrink-0 text-[13px] text-sz-n-600">
          발송 기한 지남 <b className={TEXT_OVER}>{tasks.length}건</b>
        </span>
      </DetailTitleBar>
      {!first ? (
        <SplitPanel layout="single">
          <PanelMain>
            <PanelEmpty title="남은 주문이 없습니다">
              이 공구의 늦은 주문을 모두 처리했습니다
            </PanelEmpty>
          </PanelMain>
        </SplitPanel>
      ) : (
        <SplitPanel layout="detail">
          <PanelMain>
            <div className="flex h-14 shrink-0 items-center gap-2 border-b border-sz-n-200 px-5 text-[12px] text-sz-n-600">
              <label htmlFor="bulk-carrier">택배사</label>
              <DialogSelect
                id="bulk-carrier"
                value={carrier}
                disabled={isBusy}
                onChange={(event) =>
                  setCarrier(event.target.value as DeliveryCarrier | "")
                }
                className="!w-[148px]"
              >
                <CarrierOptions />
              </DialogSelect>
              <button
                type="button"
                className={cn(PANEL_BTN, "ml-2")}
                disabled={isBusy}
                onClick={() => setOpen("paste")}
              >
                송장번호 붙여 넣기
              </button>
              <span className="ml-auto text-[13px] tabular-nums">
                송장번호{" "}
                <b className="font-semibold text-sz-n-900">
                  {filled.filter(Boolean).length}
                </b>{" "}
                / {tasks.length}
              </span>
            </div>
            <div className="min-h-0 flex-1 overflow-auto">
              <table className="w-full min-w-[690px] table-fixed border-separate border-spacing-0 text-[12px] tabular-nums text-sz-n-900">
                <colgroup>
                  <col style={{ width: 46 }} />
                  <col style={{ width: 150 }} />
                  <col style={{ width: 84 }} />
                  <col />
                  <col style={{ width: 156 }} />
                  <col style={{ width: 160 }} />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col" className={HEAD}>
                      <input
                        type="checkbox"
                        aria-label="모두 고르기"
                        className={CHECKBOX}
                        disabled={isBusy}
                        checked={isAllChecked}
                        onChange={() =>
                          setChecked(
                            isAllChecked
                              ? []
                              : tasks.map((task) => task.deliveryGroupId)
                          )
                        }
                      />
                    </th>
                    {[
                      "주문번호",
                      "받는 사람",
                      "상품",
                      "송장번호",
                      "확인할 것",
                    ].map((name) => (
                      <th key={name} scope="col" className={HEAD}>
                        {name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((task) => {
                    const id = task.deliveryGroupId;
                    const order = orders?.get(id);
                    const problem = problemOf(id);
                    const summary = order
                      ? `${order.group.itemSummary} · ${order.group.itemQuantity}개`
                      : "";
                    return (
                      <tr key={id}>
                        <td className={CELL}>
                          <input
                            type="checkbox"
                            aria-label={`${task.targetNumber} 고르기`}
                            className={CHECKBOX}
                            disabled={isBusy}
                            checked={checked.includes(id)}
                            onChange={(event) =>
                              toggle(id, event.target.checked)
                            }
                          />
                        </td>
                        <td className={cn(CELL, "truncate")}>
                          <Link
                            to={orderDetailPath(task.orderId)}
                            title={task.targetNumber}
                            className={cn(
                              LINK_CLASS,
                              "font-semibold !text-sz-n-900"
                            )}
                          >
                            {task.targetNumber}
                          </Link>
                        </td>
                        <td className={cn(CELL, "truncate")}>
                          {order?.order.recipientName}
                        </td>
                        <td className={cn(CELL, "truncate")} title={summary}>
                          {summary}
                        </td>
                        <td className={CELL}>
                          <input
                            inputMode="numeric"
                            autoComplete="off"
                            aria-label={`${task.targetNumber} 송장번호`}
                            aria-invalid={!!problem}
                            placeholder="숫자만"
                            className={MODAL_INPUT}
                            disabled={isBusy}
                            value={numbers[id] ?? ""}
                            onChange={(event) =>
                              setNumber(id, event.target.value)
                            }
                          />
                        </td>
                        <td
                          className={cn(
                            CELL,
                            "break-keep leading-4 text-sz-danger-text"
                          )}
                        >
                          {problem}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </PanelMain>
          <PanelSide>
            <PanelSideBody>
              <PanelSection title="지금">
                <NowTitle>브랜드 발송 기한 지남</NowTitle>
                <KvList labelWidth={116}>
                  <KvRow label="발송 기한">
                    <DueText dueAt={first.dueAt} unit="business" isFull />
                  </KvRow>
                  {!!first.noticeCount && (
                    <KvRow label="자동 알림">
                      {first.noticeCount}회 · 답 없음
                      {first.lastNoticeAt && (
                        <Note>
                          마지막 {formatEventTime(first.lastNoticeAt)}
                        </Note>
                      )}
                    </KvRow>
                  )}
                  <BrandContactRow marketId={first.marketId} />
                </KvList>
              </PanelSection>
              <PanelSection title="송장 대행 등록">
                <div className="[&>label:first-child]:mt-0">
                  <DialogLabel htmlFor="bulk-note" required>
                    대행 사유
                  </DialogLabel>
                  <DialogTextarea
                    id="bulk-note"
                    value={note}
                    onChange={setNote}
                    placeholder="예: 브랜드가 전화로 송장번호를 알려 줌"
                    maxLength={SHIPMENT_NOTE_MAX}
                  />
                  <DialogHint>브랜드에 알림이 갑니다.</DialogHint>
                </div>
              </PanelSection>
              <MemoPending />
            </PanelSideBody>
            <PanelActions
              note={
                toRegister.length > 0
                  ? "등록하면 배송중으로 바뀝니다"
                  : toCancel.length > 0 &&
                    "송장번호가 없는 줄만 취소할 수 있습니다"
              }
            >
              <button
                type="button"
                className={PANEL_BTN}
                disabled={toCancel.length === 0 || isBusy}
                onClick={() => setOpen("cancel")}
              >
                운영자 취소{toCancel.length > 0 && ` ${toCancel.length}건`}
              </button>
              <button
                type="button"
                className={PANEL_BTN_PRIMARY}
                disabled={
                  toRegister.length === 0 ||
                  !carrier ||
                  !note.trim() ||
                  hasProblem ||
                  isBusy
                }
                onClick={handleRegister}
              >
                송장 대행 등록
                {toRegister.length > 0 && ` ${toRegister.length}건`}
              </button>
            </PanelActions>
          </PanelSide>
        </SplitPanel>
      )}

      {open === "paste" && (
        <PasteInvoiceDialog
          tasks={tasks}
          onClose={() => setOpen(null)}
          onFill={handleFill}
        />
      )}
      {open === "cancel" && (
        <CancelDialog
          lead={
            <>
              고른 <b>{toCancel.length}건</b>을 취소합니다. 합계{" "}
              <b>
                {formatWon(
                  toCancel.reduce((sum, task) => sum + amountOf(task), 0)
                )}
              </b>
              을 PG가 바로 환불하고 재고가 돌아옵니다. 되돌릴 수 없습니다.
            </>
          }
          hasAllReasons
          isSubmitting={isBusy}
          onClose={() => setOpen(null)}
          onConfirm={handleCancel}
        >
          <ul className="mt-3 rounded-[6px] bg-sz-n-50 px-3.5 py-2.5 text-[12px] leading-6 tabular-nums">
            {toCancel.slice(0, PREVIEW_COUNT).map((task) => (
              <li key={task.deliveryGroupId} className="flex gap-4">
                <span className="font-medium">{task.targetNumber}</span>
                <span>
                  {orders?.get(task.deliveryGroupId)?.order.recipientName}
                </span>
                <span className="ml-auto">{formatWon(amountOf(task))}</span>
              </li>
            ))}
            {toCancel.length > PREVIEW_COUNT && (
              <li className="text-sz-n-600">
                외 {toCancel.length - PREVIEW_COUNT}건
              </li>
            )}
          </ul>
        </CancelDialog>
      )}
    </>
  );
}
