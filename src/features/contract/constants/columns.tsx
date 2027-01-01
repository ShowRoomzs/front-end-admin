import { DueText } from "@/common/components/Panel/DueText";
import type { PanelColumn } from "@/common/components/Panel/PanelTable";
import { parseServerDateTime } from "@/common/utils/formatDate";
import Highlight from "@/features/contract/components/shared/Highlight";
import type {
  AdminContractBoardGroup,
  AdminContractBoardRow,
} from "@/features/contract/types";
import { monthDayRange } from "@/features/contract/utils/datetime";

type Row = AdminContractBoardRow;
type Column = PanelColumn<Row>;

const titleOf = (row: Row) => row.title ?? "(공구명 없음)";

const fullDate = (at: string | null) =>
  at ? parseServerDateTime(at).format("YYYY.MM.DD") : "";

/** 「공구」 칸. 할 일 · 지금 칸이 앞에 있으면 굵게 쓰지 않는다 */
const nameColumns = (keyword: string, isBold: boolean): Array<Column> => [
  {
    key: "title",
    header: "공구",
    render: (row) => (
      <span
        title={titleOf(row)}
        className={isBold ? "font-semibold" : undefined}
      >
        <Highlight text={titleOf(row)} keyword={keyword} />
      </span>
    ),
  },
  {
    key: "brand",
    header: "브랜드",
    width: 160,
    render: (row) => <Highlight text={row.brandName} keyword={keyword} />,
  },
  {
    key: "creator",
    header: "인플루언서",
    width: 160,
    render: (row) => (
      <Highlight text={row.creatorName ?? "–"} keyword={keyword} />
    ),
  },
];

const kind = (header: string): Column => ({
  key: "kind",
  header,
  width: 120,
  render: (row) => <b className="font-semibold">{row.kindLabel}</b>,
});

/** 검토와 해지 요청은 3영업일 안에 답한다. 공구가 먼저 시작되면 그 날짜가 기한이다 */
const isBusinessDue = (row: Row) =>
  row.kind === "REVIEW" ||
  (row.kind === "TERMINATION" && row.dueAt !== row.startAt);

const due: Column = {
  key: "due",
  header: "기한",
  width: 130,
  render: (row) => (
    <DueText dueAt={row.dueAt} unit={isBusinessDue(row) ? "business" : "day"} />
  ),
};

/** 처리할 일의 마지막 칸 「지금」 */
function taskNow(row: Row): string {
  switch (row.kind) {
    case "REVIEW":
      return row.checkCount > 0 ? `확인할 것 ${row.checkCount}` : "";
    case "SIGNATURE":
      return `서명 ${row.signedCount} / 2`;
    case "CONCLUSION":
      return `문서 ${row.documentCount} / 2`;
    case "TERMINATION":
      return row.startAt
        ? `공구 시작 ${parseServerDateTime(row.startAt).format("MM.DD")}`
        : "";
    default:
      return "";
  }
}

const period: Column = {
  key: "period",
  header: "공구 기간",
  width: 170,
  render: (row) => monthDayRange(row.startAt, row.endAt),
};

/** 묶음마다 다른 표 */
export function contractColumns(
  group: AdminContractBoardGroup,
  keyword: string
): Array<Column> {
  switch (group) {
    case "TODO":
      return [
        kind("할 일"),
        ...nameColumns(keyword, false),
        due,
        { key: "now", header: "지금", width: 170, render: taskNow },
      ];
    case "WAITING":
      return [
        kind("지금"),
        ...nameColumns(keyword, false),
        due,
        {
          key: "waiting",
          header: "기다리는 것",
          width: 170,
          render: (row) => row.waitingFor,
        },
      ];
    case "CONCLUDED":
      return [
        ...nameColumns(keyword, true),
        {
          key: "status",
          header: "공구 상태",
          width: 120,
          render: (row) => row.groupBuyStatusLabel,
        },
        period,
        {
          key: "established",
          header: "계약 성립",
          width: 120,
          align: "right",
          render: (row) => fullDate(row.establishedAt),
        },
      ];
    case "CLOSED":
      return [
        ...nameColumns(keyword, true),
        {
          key: "reason",
          header: "종료 사유",
          width: 120,
          render: (row) => row.closeReasonLabel,
        },
        period,
        {
          key: "closedAt",
          header: "종료일",
          width: 120,
          align: "right",
          render: (row) => fullDate(row.closedAt),
        },
      ];
  }
}
