import { PANEL_BTN } from "@/common/components/Panel/panelStyle";
import MetricDetail from "@/features/metrics/components/MetricDetail";
import MetricList from "@/features/metrics/components/MetricList";
import PeriodBar from "@/features/metrics/components/PeriodBar";
import { METRIC_IDS } from "@/features/metrics/constants/metrics";
import type { MetricId } from "@/features/metrics/constants/metrics";
import { useMetricsPeriodData } from "@/features/metrics/hooks/useMetricsPeriodData";
import {
  MAX_CUSTOM_DAYS,
  formatIso,
  getCustomPeriod,
  getFirstDay,
  getPeriod,
  getPrevious,
  getYesterday,
  parseDay,
  periodNote,
} from "@/features/metrics/utils/period";
import type { Period } from "@/features/metrics/utils/period";
import { isAxiosError } from "axios";
import { useSearchParams } from "react-router-dom";

/** 주소에서 기간을 읽는다 — 틀린 값이면 어제가 든 달 */
function readPeriod(params: URLSearchParams, yesterday: number): Period {
  const unit = params.get("unit");
  const first = getFirstDay(yesterday);
  if (unit === "c") {
    const from = parseDay(params.get("from"));
    const to = parseDay(params.get("to"));
    if (
      from !== null &&
      to !== null &&
      from >= first &&
      from <= to &&
      to <= yesterday &&
      to - from < MAX_CUSTOM_DAYS
    ) {
      return getCustomPeriod(from, to);
    }
  }
  const at = parseDay(params.get("at")) ?? yesterday;
  const day = Math.min(yesterday, Math.max(first, at));
  return getPeriod(
    unit === "w" || unit === "q" || unit === "y" ? unit : "m",
    day,
    yesterday
  );
}

function readMetric(value: string | null): MetricId {
  return METRIC_IDS.find((id) => id === value) ?? "gmv";
}

function getErrorMessage(error: unknown) {
  const message = isAxiosError<{ message?: string }>(error)
    ? error.response?.data?.message
    : null;
  return message || "운영 지표를 불러오지 못했습니다";
}

/** 21 운영 지표 — 왼쪽에서 숫자를 고르면 오른쪽 그래프와 표가 그 숫자의 것으로 바뀐다 */
export default function MetricsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const yesterday = getYesterday();
  const period = readPeriod(searchParams, yesterday);
  const previous = getPrevious(period);
  const metricId = readMetric(searchParams.get("metric"));
  const result = useMetricsPeriodData(period, previous, yesterday);

  const update = (next: Record<string, string>, replace = false) => {
    const params = new URLSearchParams(next);
    if (!("metric" in next) && metricId !== "gmv") {
      params.set("metric", metricId);
    }
    setSearchParams(params, { replace });
  };

  const selectMetric = (id: MetricId) => {
    const params = new URLSearchParams(searchParams);
    if (id === "gmv") params.delete("metric");
    else params.set("metric", id);
    setSearchParams(params, { replace: true });
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PeriodBar
        key={`${period.unit}-${period.start}-${period.end}`}
        period={period}
        yesterday={yesterday}
        note={periodNote(period, result.isFirstPeriod ? null : previous)}
        onChange={(unit, day) =>
          update({
            unit,
            // 어제가 든 기간이면 날짜를 적지 않는다 — 내일 열어도 최근 기간이 열린다
            ...(getPeriod(unit, day, yesterday).end < yesterday && {
              at: formatIso(day),
            }),
          })
        }
        onApplyCustom={(from, to) =>
          update({ unit: "c", from: formatIso(from), to: formatIso(to) })
        }
      />
      <div className="grid min-h-0 flex-1 grid-cols-[372px_minmax(0,1fr)] overflow-hidden rounded-[10px] border border-sz-n-200 bg-white max-[1180px]:grid-cols-[320px_minmax(0,1fr)]">
        <MetricList
          selected={metricId}
          values={result.values}
          previousValues={result.previousValues}
          hasFailed={result.current.isError}
          onSelect={selectMetric}
        />
        {result.current.isError ? (
          <div className="flex flex-col items-center justify-center gap-3 text-[14px] text-sz-n-600">
            {getErrorMessage(result.current.error)}
            <button
              type="button"
              className={PANEL_BTN}
              onClick={() => result.current.refetch()}
            >
              다시 시도
            </button>
          </div>
        ) : (
          <MetricDetail
            key={`${metricId}-${period.unit}-${period.start}-${period.end}`}
            id={metricId}
            period={period}
            previous={previous}
            yesterday={yesterday}
            result={result}
          />
        )}
      </div>
    </div>
  );
}
