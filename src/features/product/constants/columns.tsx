import {
  PanelRowName,
  type PanelColumn,
} from "@/common/components/Panel/PanelTable";
import {
  TEXT_FAINT,
  TEXT_OVER,
  TEXT_QUIET,
} from "@/common/components/Panel/panelStyle";
import { formatDue } from "@/common/utils/dueText";
import { formatDateOnly } from "@/common/utils/formatDate";
import { PRODUCT_GROUP_BUY_STATUS } from "@/features/product/constants/params";
import type {
  AdminProductListItem,
  ProductListSortType,
} from "@/features/product/services/productService";
import { displayStatusText } from "@/features/product/utils/displayStatus";

type Column = PanelColumn<AdminProductListItem>;

/** 맨 오른쪽 열 — 정렬에 따라 재고 · 수정일 · 등록일로 바뀐다 */
const LAST_COLUMN: Record<
  ProductListSortType,
  Pick<Column, "header" | "render">
> = {
  STOCK_ASC: {
    header: "재고",
    render: ({ stock }) =>
      stock ? stock.toLocaleString() : <span className={TEXT_FAINT}>품절</span>,
  },
  MODIFIED_AT: {
    header: "수정일",
    render: (row) => formatDateOnly(row.modifiedAt),
  },
  CREATED_AT: {
    header: "등록일",
    render: (row) => formatDateOnly(row.createdAt),
  },
};

/** 재검토 대기만 기한이 있다 */
function renderDue(row: AdminProductListItem) {
  if (row.displayStatus !== "PENDING_REVIEW" || row.deletedAt) return null;
  if (!row.reviewDueAt) return <span className={TEXT_FAINT}>준비 중</span>;
  const due = formatDue(row.reviewDueAt);
  return <span className={due.isOver ? TEXT_OVER : undefined}>{due.text}</span>;
}

export function productColumns(sortType: ProductListSortType): Array<Column> {
  return [
    {
      key: "name",
      header: "상품",
      render: (row, isSelected) => (
        <div className="flex min-w-0 items-center gap-2.5">
          {row.thumbnailUrl ? (
            <img
              src={row.thumbnailUrl}
              alt=""
              loading="lazy"
              className="size-8 shrink-0 rounded-[4px] bg-sz-n-200 object-cover"
            />
          ) : (
            <span className="size-8 shrink-0 rounded-[4px] bg-sz-n-200" />
          )}
          <PanelRowName name={row.name} isSelected={isSelected} />
        </div>
      ),
    },
    {
      key: "marketName",
      header: "브랜드",
      width: 98,
      render: (row) => <span title={row.marketName}>{row.marketName}</span>,
    },
    {
      key: "displayStatus",
      header: "진열 상태",
      width: 92,
      render: (row) => {
        const isQuiet =
          row.deletedAt !== null ||
          row.displayStatus === "DISPLAY" ||
          row.displayStatus === "HIDE_REQUEST";
        return (
          <span className={isQuiet ? TEXT_QUIET : undefined}>
            {displayStatusText(row.displayStatus, row.deletedAt)}
          </span>
        );
      },
    },
    {
      key: "due",
      header: "기한",
      width: 82,
      render: renderDue,
    },
    {
      key: "groupBuy",
      header: "공구",
      width: 68,
      render: (row) =>
        row.groupBuyStatus === "NOT_CONNECTED" ? (
          <span className={TEXT_QUIET}>없음</span>
        ) : (
          PRODUCT_GROUP_BUY_STATUS[row.groupBuyStatus]
        ),
    },
    {
      key: "last",
      width: 106,
      align: "right",
      ...LAST_COLUMN[sortType],
    },
  ];
}
