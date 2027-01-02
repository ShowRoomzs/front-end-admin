import {
  type InvoiceLine,
  SAME_LINE,
  SHIPMENT_NOTE_MAX,
  shipmentNotePlaceholder,
} from "@/features/order/constants/shipment";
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
import { columnWidth } from "@/common/components/Panel/columnWidth";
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
import { CarrierOptions } from "@/features/order/components/detail/ShipmentForm";
import { CancelDialog } from "@/features/order/components/dialogs/CancelDialog";
import { PasteInvoiceDialog } from "@/features/order/components/dialogs/PasteInvoiceDialog";
import {
  BrandContactRow,
  DetailPlaceholder,
} from "@/features/order/components/shared/detailParts";
import { MODAL_INPUT } from "@/features/order/components/shared/filterStyle";
import {
  ORDER_LIST_PATH,
  orderDetailPath,
} from "@/features/order/constants/params";
import { ORDER_QUERY_KEYS } from "@/features/order/constants/queryKeys";
import { useNextOrderTask } from "@/features/order/hooks/useNextOrderTask";
import {
  useCancelGroup,
  useRegisterShipment,
} from "@/features/order/hooks/useOrderMutations";
import {
  useGetGroupBuyShipping,
  useGetLateQuantities,
  useLoadOrderDetail,
} from "@/features/order/hooks/useOrderQueries";
import { useOrderTasks } from "@/features/order/hooks/useOrderTasks";
import type {
  CancelCommand,
  DeliveryCarrier,
  OrderTodo,
} from "@/features/order/types";
import {
  getOrderErrorCode,
  getOrderErrorMessage,
} from "@/features/order/utils/apiError";
import {
  formatInvoice,
  formatNumber,
  formatWon,
} from "@/features/order/utils/format";
import type { PastedInvoice } from "@/features/order/utils/pasteInvoices";
import {
  getShipItems,
  hasManyItems,
  matchInvoices,
  onlyDigits,
  type ShipItem,
  toParcels,
} from "@/features/order/utils/shipItems";
import { isShipTask } from "@/features/order/utils/tasks";
import { RecordMemoSection } from "@/features/recordMemo/components/RecordMemoSection";
import { cn } from "@/lib/utils";
import { Fragment, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

const PASTE_NOTE = "브랜드가 보낸 송장번호로 등록";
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
/** 한 주문의 둘째 상품 줄 — 위 줄과 붙어 보이게 선을 긋지 않는다 */
const SPLIT_CELL = "h-[40px] border-b border-sz-n-100 px-2.5 pb-2 last:pr-5";
const CHECKBOX = "block size-4 cursor-pointer accent-sz-accent-500";

const itemLabel = (item: ShipItem) => `${item.name} · ${item.quantity}개`;

/** 여러 건 함께 처리(시안 06a C) — 같은 공구 · 같은 기한의 늦은 주문에 송장을 한꺼번에 넣는다 */
export default function OrderBulk() {
  const [search] = useSearchParams();
  const groupBuyId = Number(search.get("groupBuyId"));
  const dueAt = search.get("dueAt");

  // 목록 · 다음 할 일과 같은 조회를 써서 한 번만 받는다
  const { data, isPending, isError, refetch } = useOrderTasks();
  const tasks = (data ?? []).filter(
    (task) =>
      isShipTask(task) && task.groupBuyId === groupBuyId && task.dueAt === dueAt
  );
  // 다 처리하고 나면 줄이 사라지므로 이름을 남겨 둔다
  const [title, setTitle] = useState("");
  const nextTitle = tasks[0]?.groupBuyTitle ?? "";
  if (nextTitle && nextTitle !== title) setTitle(nextTitle);

  if (isPending || isError) {
    return (
      <DetailPlaceholder
        title={title}
        listPath={ORDER_LIST_PATH}
        backLabel="주문 목록으로"
        isError={isError}
        onRetry={refetch}
      />
    );
  }
  return (
    <BulkPanel
      // 다음 묶음으로 넘어가면 앞에서 적던 것을 비운다
      key={search.toString()}
      title={title || "발송 기한 지난 주문"}
      tasks={tasks}
    />
  );
}

function BulkPanel(props: { title: string; tasks: Array<OrderTodo> }) {
  const { title, tasks } = props;
  const [carrier, setCarrier] = useState<DeliveryCarrier | "">("CJ");
  const [numbers, setNumbers] = useState<Record<number, string>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  /** 상품마다 송장을 적는 주문 — 아직 보내지 않은 상품 */
  const [splits, setSplits] = useState<Record<number, Array<ShipItem>>>({});
  const [lines, setLines] = useState<
    Record<number, Record<number, InvoiceLine>>
  >({});
  const [checked, setChecked] = useState<Array<number>>([]);
  const [note, setNote] = useState("");
  const [open, setOpen] = useState<"paste" | "cancel" | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const registerShipment = useRegisterShipment();
  const cancelGroup = useCancelGroup();
  const openNext = useNextOrderTask();
  const loadDetail = useLoadOrderDetail();
  const { data: quantities } = useGetLateQuantities(
    tasks[0]?.groupBuyId ?? null
  );
  const { data: shipping } = useGetGroupBuyShipping();
  const progress = shipping?.find(
    (row) => row.groupBuyId === tasks[0]?.groupBuyId
  );
  /** 상품이 하나면 개수까지 — 여럿이면 나눠 적을 때 상품마다 나온다 */
  const summaryOf = (task: OrderTodo) => {
    const quantity = quantities?.get(task.deliveryGroupId);
    return quantity && !hasManyItems(task.itemSummary)
      ? `${task.itemSummary} · ${quantity}개`
      : task.itemSummary;
  };

  const invoiceOf = (id: number) => onlyDigits(numbers[id] ?? "");
  const filled = tasks.map((task) => invoiceOf(task.deliveryGroupId));
  /** 한 주문의 송장들 — 상품마다 나눴으면 여러 장일 수 있다 */
  const parcelsOf = (id: number) =>
    toParcels(
      splits[id] ?? [],
      { carrier, trackingNumber: numbers[id] ?? "" },
      Object.fromEntries(
        Object.entries(lines[id] ?? {}).map(([no, line]) => [
          no,
          { ...line, carrier },
        ])
      )
    );
  const allInvoices = tasks.flatMap((task) =>
    parcelsOf(task.deliveryGroupId).map((parcel) => parcel.trackingNumber)
  );
  const problemOf = (id: number) => {
    const invoices = parcelsOf(id).map((parcel) => parcel.trackingNumber);
    if (
      invoices.some(
        (invoice) =>
          invoice && allInvoices.filter((value) => value === invoice).length > 1
      )
    ) {
      return "같은 번호가 두 번 있음";
    }
    if (invoices.some(Boolean) && invoices.some((invoice) => !invoice)) {
      return "번호가 빈 상품이 있음";
    }
    return errors[id];
  };
  const picked = tasks.filter((task) => checked.includes(task.deliveryGroupId));
  const toRegister = picked.filter((task) => invoiceOf(task.deliveryGroupId));
  const toCancel = picked.filter((task) => !invoiceOf(task.deliveryGroupId));
  const hasProblem = toRegister.some((task) => problemOf(task.deliveryGroupId));

  const toggle = (id: number, isOn: boolean) =>
    setChecked((ids) =>
      isOn
        ? [...ids.filter((item) => item !== id), id]
        : ids.filter((item) => item !== id)
    );
  const clearError = (id: number) =>
    setErrors((all) => {
      const rest = { ...all };
      delete rest[id];
      return rest;
    });
  const setNumber = (id: number, value: string) => {
    setNumbers((all) => ({ ...all, [id]: value }));
    clearError(id);
    toggle(id, onlyDigits(value) !== "");
  };
  const setLine = (id: number, itemNo: number, line: InvoiceLine) => {
    setLines((all) => ({ ...all, [id]: { ...all[id], [itemNo]: line } }));
    clearError(id);
  };

  /** 주문의 상품을 받아 줄을 나눈다 — 나눌 수 없으면 null */
  const split = async (task: OrderTodo) => {
    const id = task.deliveryGroupId;
    try {
      const detail = await loadDetail(task.orderId);
      const group = detail.groups.find((row) => row.deliveryGroupId === id);
      const items = group ? getShipItems(group) : [];
      if (items.length < 2) {
        setErrors((all) => ({ ...all, [id]: "나눌 수 없음 · 상세에서 처리" }));
        return null;
      }
      setSplits((all) => ({ ...all, [id]: items }));
      return items;
    } catch {
      // 공용 알림이 이유를 띄운다
      return null;
    }
  };
  const handleSplit = async (task: OrderTodo) => {
    setIsBusy(true);
    await split(task);
    setIsBusy(false);
  };

  const handleFill = async (pasted: Map<number, Array<PastedInvoice>>) => {
    setOpen(null);
    setErrors({});
    setIsBusy(true);
    const nextNumbers: Record<number, string> = {};
    for (const task of tasks) {
      const id = task.deliveryGroupId;
      const rows = pasted.get(id);
      if (!rows) continue;
      const hasMany = new Set(rows.map((row) => row.invoice)).size > 1;
      // 브랜드가 상품마다 다른 번호를 보냈을 때만 줄을 나눈다
      const items =
        hasMany && hasManyItems(task.itemSummary)
          ? (splits[id] ?? (await split(task)))
          : null;
      if (!items) {
        nextNumbers[id] = formatInvoice(rows[rows.length - 1].invoice);
        setLines((all) => ({ ...all, [id]: {} }));
        continue;
      }
      const [first, ...rest] = matchInvoices(items, rows);
      nextNumbers[id] = formatInvoice(first);
      setLines((all) => ({
        ...all,
        [id]: Object.fromEntries(
          rest.map((trackingNumber, index) => [
            items[index + 1].itemNo,
            {
              isSame: !trackingNumber,
              carrier: "",
              trackingNumber: formatInvoice(trackingNumber),
            } satisfies InvoiceLine,
          ])
        ),
      }));
    }
    setIsBusy(false);
    setNumbers((all) => ({ ...all, ...nextNumbers }));
    setChecked([...pasted.keys()]);
    if (!note.trim()) setNote(PASTE_NOTE);
  };

  const finish = (doneIds: Array<number>) => {
    setChecked((ids) => ids.filter((id) => !doneIds.includes(id)));
    if (doneIds.length === tasks.length) openNext(doneIds[0]);
  };

  /** 송장이 여러 장인 주문이 중간에 실패하면 들어간 상품의 줄을 지운다 */
  const keepUnsent = (id: number, sent: Array<number>) => {
    const left = (splits[id] ?? []).filter(
      (item) => !sent.includes(item.itemNo)
    );
    const invoices = left.map(
      (item) =>
        parcelsOf(id).find((parcel) => parcel.itemNos?.includes(item.itemNo))
          ?.trackingNumber ?? ""
    );
    setSplits((all) => ({ ...all, [id]: left }));
    setNumbers((all) => ({ ...all, [id]: invoices[0] }));
    setLines((all) => ({
      ...all,
      [id]: Object.fromEntries(
        left.slice(1).map((item, index) => [
          item.itemNo,
          {
            isSame: false,
            carrier: "",
            trackingNumber: invoices[index + 1],
          } satisfies InvoiceLine,
        ])
      ),
    }));
  };

  const handleRegister = async () => {
    if (!carrier) return;
    setIsBusy(true);
    const doneIds: Array<number> = [];
    const failed: Record<number, string> = {};
    // 같은 번호를 동시에 보내면 서버가 겹침을 못 가리므로 하나씩 보낸다
    for (const task of toRegister) {
      const id = task.deliveryGroupId;
      const parcels = parcelsOf(id);
      const sent: Array<number> = [];
      try {
        for (const { trackingNumber, itemNos = [] } of parcels) {
          await registerShipment.mutateAsync({
            orderId: task.orderId,
            deliveryGroupId: id,
            body: {
              carrier,
              trackingNumber,
              note: note.trim(),
              itemNos: parcels.length > 1 ? itemNos : undefined,
            },
          });
          sent.push(...itemNos);
        }
        doneIds.push(id);
      } catch (error) {
        failed[id] = invoiceError(error);
        if (sent.length > 0) keepUnsent(id, sent);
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
              <table className="w-full min-w-[590px] table-fixed border-separate border-spacing-0 text-[12px] tabular-nums text-sz-n-900">
                <colgroup>
                  <col style={{ width: 42 }} />
                  <col style={{ width: 132 }} />
                  <col
                    style={{
                      width: columnWidth({ width: 72, narrowWidth: 66 }),
                    }}
                  />
                  <col />
                  <col
                    style={{
                      width: columnWidth({ width: 156, narrowWidth: 146 }),
                    }}
                  />
                  <col
                    style={{
                      width: columnWidth({ width: 132, narrowWidth: 112 }),
                    }}
                  />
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
                    const problem = problemOf(id);
                    const items = splits[id] ?? [];
                    const isSplit = items.length > 1;
                    const cell = isSplit ? cn(CELL, "border-b-0") : CELL;
                    const itemText =
                      items.length > 0 ? itemLabel(items[0]) : summaryOf(task);
                    let above = numbers[id] ?? "";
                    return (
                      <Fragment key={id}>
                        <tr>
                          <td className={cell}>
                            <input
                              type="checkbox"
                              aria-label={`${task.orderNumber} 고르기`}
                              className={CHECKBOX}
                              disabled={isBusy}
                              checked={checked.includes(id)}
                              onChange={(event) =>
                                toggle(id, event.target.checked)
                              }
                            />
                          </td>
                          <td className={cn(cell, "truncate")}>
                            <Link
                              to={orderDetailPath(task.orderId)}
                              title={task.orderNumber}
                              className={cn(
                                LINK_CLASS,
                                "font-semibold !text-sz-n-900"
                              )}
                            >
                              {task.orderNumber}
                            </Link>
                          </td>
                          <td className={cn(cell, "truncate")}>
                            {task.recipientName}
                          </td>
                          <td className={cn(cell, "truncate")} title={itemText}>
                            {itemText}
                          </td>
                          <td className={cell}>
                            <input
                              inputMode="numeric"
                              autoComplete="off"
                              aria-label={`${task.orderNumber} 송장번호`}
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
                          <td className={cn(cell, "break-keep leading-4")}>
                            {problem ? (
                              <span className="text-sz-danger-text">
                                {problem}
                              </span>
                            ) : (
                              items.length === 0 &&
                              hasManyItems(task.itemSummary) && (
                                <button
                                  type="button"
                                  className={LINK_CLASS}
                                  disabled={isBusy}
                                  onClick={() => handleSplit(task)}
                                >
                                  상품마다 적기
                                </button>
                              )
                            )}
                          </td>
                        </tr>
                        {items.slice(1).map((item, index) => {
                          const line = lines[id]?.[item.itemNo] ?? SAME_LINE;
                          if (!line.isSame) above = line.trackingNumber;
                          const itemCell = cn(
                            SPLIT_CELL,
                            index < items.length - 2 && "border-b-0"
                          );
                          return (
                            <tr key={item.itemNo}>
                              <td className={itemCell} />
                              <td className={itemCell} />
                              <td className={itemCell} />
                              <td
                                className={cn(itemCell, "truncate")}
                                title={itemLabel(item)}
                              >
                                {itemLabel(item)}
                              </td>
                              <td className={itemCell}>
                                <input
                                  inputMode="numeric"
                                  autoComplete="off"
                                  aria-label={`${task.orderNumber} ${item.name} 송장번호`}
                                  placeholder="숫자만"
                                  className={MODAL_INPUT}
                                  disabled={isBusy || line.isSame}
                                  value={above}
                                  onChange={(event) =>
                                    setLine(id, item.itemNo, {
                                      ...line,
                                      trackingNumber: event.target.value,
                                    })
                                  }
                                />
                              </td>
                              <td className={itemCell}>
                                <label className="flex w-fit cursor-pointer items-center gap-2">
                                  <input
                                    type="checkbox"
                                    className={CHECKBOX}
                                    disabled={isBusy}
                                    checked={line.isSame}
                                    onChange={(event) =>
                                      setLine(id, item.itemNo, {
                                        ...line,
                                        isSame: event.target.checked,
                                      })
                                    }
                                  />
                                  위와 같은 송장
                                </label>
                              </td>
                            </tr>
                          );
                        })}
                      </Fragment>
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
                  {progress && (
                    <KvRow label="보낸 주문">
                      {formatNumber(progress.shippedCount)} /{" "}
                      {formatNumber(
                        progress.shippedCount + progress.remainingCount
                      )}
                      건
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
                    placeholder={shipmentNotePlaceholder()}
                    maxLength={SHIPMENT_NOTE_MAX}
                  />
                  <DialogHint>브랜드에 알림이 갑니다.</DialogHint>
                </div>
              </PanelSection>
              <RecordMemoSection
                type="ORDER"
                targetIds={tasks.map((task) => task.deliveryGroupId)}
                memos={tasks.flatMap((task) => task.lastMemo ?? [])}
                listKeys={[ORDER_QUERY_KEYS.TASKS]}
              />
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
                  toCancel.reduce((sum, task) => sum + task.amount, 0)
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
          <ul className="mt-2.5 rounded-[6px] bg-sz-n-100 px-3 py-2.5 text-[12px] leading-[1.7] tabular-nums">
            {toCancel.slice(0, PREVIEW_COUNT).map((task) => (
              <li key={task.deliveryGroupId} className="flex gap-3.5">
                <span>{task.orderNumber}</span>
                <span>{task.recipientName}</span>
                <span className="ml-auto">{formatWon(task.amount)}</span>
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
