import { INTEGRATION_ORDER } from "@/features/home/constants/labels";
import type { AdminHomeIntegration } from "@/features/home/types";
import {
  integrationLabel,
  isIntegrationDown,
  serverClock,
} from "@/features/home/utils/format";
import { cn } from "@/lib/utils";

function sortIntegrations(integrations: Array<AdminHomeIntegration>) {
  const rank = (key: string) => {
    const index = INTEGRATION_ORDER.indexOf(
      key as (typeof INTEGRATION_ORDER)[number]
    );
    return index === -1 ? INTEGRATION_ORDER.length : index;
  };
  return [...integrations].sort((a, b) => rank(a.key) - rank(b.key));
}

function stateText(status: string) {
  switch (status) {
    case "OK":
      return "정상";
    case "DEGRADED":
      return "지연";
    case "DOWN":
      return "장애";
    case "DISABLED":
      return "꺼짐";
    default:
      return "직접 확인";
  }
}

/** 제목 줄 연동 상태(시안 `.conn`) — 정상은 초록 점, 지연 · 장애는 위험색, 연동하지 않는 것은 빈 점 */
export function IntegrationLine(props: {
  integrations: Array<AdminHomeIntegration>;
}) {
  return (
    <div className="flex gap-[18px] text-[12px] whitespace-nowrap text-sz-n-600">
      {sortIntegrations(props.integrations).map((integration) => {
        const isDown = isIntegrationDown(integration);
        return (
          <span
            key={integration.key}
            title={integration.message ?? undefined}
            className={cn(
              "inline-flex items-center gap-1.5",
              isDown && "font-semibold text-sz-danger-text"
            )}
          >
            <i
              className={cn(
                "size-[7px] rounded-full",
                isDown
                  ? "bg-sz-danger-text"
                  : integration.status === "OK"
                    ? "bg-sz-success-text"
                    : "border-[1.5px] border-sz-n-400"
              )}
            />
            {integrationLabel(integration)} {stateText(integration.status)}
          </span>
        );
      })}
    </div>
  );
}

function BannerText(props: { integration: AdminHomeIntegration }) {
  const { integration } = props;
  const since = integration.since
    ? `${serverClock(integration.since)}부터 `
    : "";

  if (integration.key === "DELIVERY_TRACKING") {
    return (
      <span>
        <b className="font-semibold">
          배송 추적 연동 {integration.status === "DOWN" ? "장애" : "응답 지연"}
        </b>{" "}
        · {since}배송 이상 판정을 멈췄습니다. 복구될 때까지 주문 관리의 「배송
        이상」이 실제보다 적게 보일 수 있습니다.
      </span>
    );
  }

  const parts = [
    integration.message && `${since}${integration.message}`,
    integration.affectedQueues.length > 0 &&
      `영향받는 할 일: ${integration.affectedQueues
        .map((queue) => `「${queue}」`)
        .join(" ")}`,
  ].filter(Boolean);
  return (
    <span>
      <b className="font-semibold">{integrationLabel(integration)} 연동 이상</b>
      {parts.map((part) => ` · ${part}`)}
    </span>
  );
}

/**
 * 연동 장애 배너(H3 `.bn`) — 연동이 끊기면 할 일 숫자가 틀릴 수 있어 가장 먼저 알린다.
 * 닫을 수 없고 서버가 정상으로 돌려주면 사라진다.
 */
export function IntegrationBanner(props: {
  integrations: Array<AdminHomeIntegration>;
}) {
  return props.integrations.filter(isIntegrationDown).map((integration) => (
    <div
      key={integration.key}
      role="alert"
      className="mb-4 flex items-start gap-2.5 rounded-[8px] bg-sz-danger-bg px-4 py-[9px] text-[12px] leading-[1.6] text-sz-danger-text"
    >
      <svg
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        className="mt-[3px] size-3.5 shrink-0"
      >
        <path
          d="M8 2.3 14.2 13.1H1.8z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M8 6.5v3"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="8" cy="11.3" r=".85" fill="currentColor" />
      </svg>
      <BannerText integration={integration} />
    </div>
  ));
}
