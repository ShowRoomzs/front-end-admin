import { PANEL_BTN } from "@/common/components/Panel/panelStyle";
import MetricDetail, {
  DetailSkeleton,
} from "@/features/metrics/components/MetricDetail";
import MetricList from "@/features/metrics/components/MetricList";
import PeriodBar from "@/features/metrics/components/PeriodBar";
import { METRICS } from "@/features/metrics/constants/metrics";
import { useMetricsSummary } from "@/features/metrics/hooks/useAdminMetrics";
import type { MetricKey } from "@/features/metrics/types";
import { getMetricsError } from "@/features/metrics/utils/error";
import { getCompare } from "@/features/metrics/utils/figures";
import {
  MAX_CUSTOM_DAYS,
  formatIso,
  getCustomPeriod,
  getFirstDay,
  getPeriod,
  getYesterday,
  parseDay,
  periodNote,
  toPeriodParams,
} from "@/features/metrics/utils/period";
import type { Period } from "@/features/metrics/utils/period";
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

function readMetric(value: string | null): MetricKey {
  return METRICS.find(({ key }) => key === value)?.key ?? "GMV";
}

/** 21 운영 지표 — 왼쪽에서 숫자를 고르면 오른쪽 그래프와 표가 그 숫자의 것으로 바뀐다 */
export default function MetricsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const yesterday = getYesterday();
  const period = readPeriod(searchParams, yesterday);
  const metricKey = readMetric(searchParams.get("metric"));
  const { data, error, refetch } = useMetricsSummary(toPeriodParams(period));
  const compare = data ? getCompare(data) : null;
  const metric = data?.metrics.find(({ key }) => key === metricKey);

  const update = (next: Record<string, string>, replace = false) => {
    const params = new URLSearchParams(next);
    if (!("metric" in next) && metricKey !== "GMV") {
      params.set("metric", metricKey);
    }
    setSearchParams(params, { replace });
  };

  const selectMetric = (key: MetricKey) => {
    const params = new URLSearchParams(searchParams);
    if (key === "GMV") params.delete("metric");
    else params.set("metric", key);
    setSearchParams(params, { replace: true });
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PeriodBar
        key={`${period.unit}-${period.start}-${period.end}`}
        period={period}
        yesterday={yesterday}
        firstDay={getFirstDay(yesterday, data?.serviceOpenDate)}
        note={data ? periodNote(period, data, compare) : ""}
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
          selected={metricKey}
          metrics={data?.metrics}
          isCompared={compare !== null}
          hasFailed={Boolean(error)}
          onSelect={selectMetric}
        />
        {error ? (
          <div className="flex flex-col items-center justify-center gap-3 text-[14px] text-sz-n-600">
            {getMetricsError(error)}
            <button
              type="button"
              className={PANEL_BTN}
              onClick={() => refetch()}
            >
              다시 시도
            </button>
          </div>
        ) : data && metric ? (
          <MetricDetail
            key={`${metricKey}-${period.unit}-${period.start}-${period.end}`}
            metric={metric}
            data={data}
            period={period}
            yesterday={yesterday}
          />
        ) : (
          <DetailSkeleton
            name={METRICS.find(({ key }) => key === metricKey)?.label ?? ""}
          />
        )}
      </div>
    </div>
  );
}
