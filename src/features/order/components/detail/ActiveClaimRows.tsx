import { KvRow } from "@/common/components/Panel/PanelSide";
import { formatEventTime } from "@/common/utils/dueText";
import { useGetClaimRow } from "@/features/claim/hooks/useAdminClaimQueries";
import { InvoiceText, Note } from "@/features/order/components/shared/detailParts";
import type {
  AdminOrderActiveClaim,
  AdminOrderDetail,
  AdminOrderGroupDetail,
} from "@/features/order/types";
import { formatWon } from "@/features/order/utils/format";

/** 재발송 기한 — 검수를 통과한 다음 영업일부터(서버 재발송 기한과 같다) */
const RESHIP_BUSINESS_DAYS = 2;

type ClaimProps = { claim: AdminOrderActiveClaim };

/** 진행 중인 반품 · 교환의 사유와 배송비를 내는 쪽 — 주문 상세에는 없어 반품·교환 목록에서 읽는다 */
export function ActiveClaimReason({ claim }: ClaimProps) {
  const { data: row } = useGetClaimRow(claim.claimNumber);
  if (!row) return null;
  return (
    <KvRow label="사유">
      {row.claim.reasonLabel}
      {row.feeBearer && (
        <Note>{row.feeBearer === "SELLER" ? "브랜드" : "소비자"} 부담</Note>
      )}
    </KvRow>
  );
}

/** 바꿀 옵션까지 적은 상품 옵션 — 「21호에서 23호로」 */
export function ExchangeOption(props: ClaimProps & { from: string | null }) {
  const { data: row } = useGetClaimRow(props.claim.claimNumber);
  const to = row?.claim.exchangeOptionName;
  return <>{to ? `${props.from ?? "—"} → ${to}` : (props.from ?? "—")}</>;
}

/** 배송의 「회수 · 재발송」 줄 */
export function ActiveClaimShipping({ claim }: ClaimProps) {
  const { data: row } = useGetClaimRow(claim.claimNumber);
  if (!row) return null;
  const { collection, reshipTrackingNumber, ...rest } = row.claim;
  return (
    <>
      <KvRow label="회수">
        {collection?.trackingNumber ? (
          <>
            <InvoiceText
              carrier={collection.carrier}
              carrierLabel={collection.carrierLabel}
              trackingNumber={collection.trackingNumber}
            />
            {collection.lastTrackingAt && (
              <Note>
                {[
                  collection.lastTrackingLabel,
                  formatEventTime(collection.lastTrackingAt),
                ]
                  .filter(Boolean)
                  .join(" ")}
              </Note>
            )}
          </>
        ) : (
          "소비자가 아직 입력하지 않음"
        )}
      </KvRow>
      {claim.type === "EXCHANGE" && (
        <KvRow label="재발송">
          {reshipTrackingNumber ? (
            <InvoiceText
              carrier={rest.reshipCarrier}
              carrierLabel={rest.reshipCarrierLabel}
              trackingNumber={reshipTrackingNumber}
            />
          ) : rest.reshipReason ? (
            "아직 등록되지 않음"
          ) : (
            `검수를 통과하면 브랜드가 ${RESHIP_BUSINESS_DAYS}영업일 내에 등록`
          )}
        </KvRow>
      )}
    </>
  );
}

/** 소비자가 낸 교환 배송비 — 브랜드 정산에 더한다 */
export function ExchangeFeeRow(props: {
  detail: AdminOrderDetail;
  group: AdminOrderGroupDetail;
}) {
  const { detail, group } = props;
  const paid = detail.additionalPayments.filter(
    (row) =>
      row.deliveryGroupId === group.deliveryGroupId &&
      row.chargeType === "EXCHANGE_RESHIP" &&
      row.status === "PAID"
  );
  if (paid.length === 0) return null;
  return (
    <KvRow label="교환 배송비">
      {formatWon(paid.reduce((sum, row) => sum + row.amount, 0))} · 브랜드
      정산에 더함
    </KvRow>
  );
}
