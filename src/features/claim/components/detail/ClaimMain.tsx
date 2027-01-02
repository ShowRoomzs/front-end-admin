import { KvList, KvRow } from "@/common/components/Panel/PanelSide";
import {
  DetailBody,
  DetailSection,
  PanelLink,
  QuoteBox,
} from "@/common/components/Panel/StatusBlocks";
import { formatEventTime } from "@/common/utils/dueText";
import {
  PhotoDialog,
  type PhotoSide,
} from "@/features/claim/components/dialogs/PhotoDialog";
import {
  claimDetailPath,
  LEGAL_BASIS_TEXT,
  RESHIP_REASON_LABEL,
} from "@/features/claim/constants/params";
import type { ClaimDetail, ClaimFreightRow } from "@/features/claim/types";
import {
  eventAt,
  exchangeFeePayment,
  feeBearerText,
  isAcceptedRefund,
  isFreightDispute,
  refundRows,
  splitPartner,
  type ClaimTaskKind,
} from "@/features/claim/utils/view";
import {
  AmountTable,
  DealHeading,
  InvoiceText,
  Note,
  PhotoStrip,
  ProductTable,
  TwoColumns,
} from "@/features/order/components/shared/detailParts";
import {
  consumerPath,
  inquiryPath,
  orderDetailPath,
} from "@/features/order/constants/params";
import type { AdminOrderDetail } from "@/features/order/types";
import {
  formatFullDateTime,
  formatMonthDay,
  formatWon,
  itemName,
} from "@/features/order/utils/format";
import { useState, type ReactNode } from "react";

export type Verdict = "ACCEPT" | "KEEP";

type VerdictRow = [label: string, keep: ReactNode, accept: ReactNode];

/** 뺀 배송비에 낸 이의 — 받아들이면 배송비만 더 환불한다 */
function freightRows(detail: ClaimDetail): Array<VerdictRow> {
  const { refund, inspection } = detail.claim;
  const back = detail.disputeRefundAmount ?? 0;
  const bearer: VerdictRow = ["배송비 부담", "소비자", "브랜드"];
  if (!refund) {
    const fee = inspection?.overturnFee ?? 0;
    return [
      [
        "교환 배송비",
        back > 0 ? `${formatWon(back)} · 이미 냄` : `${formatWon(fee)} 결제`,
        back > 0 ? `${formatWon(back)} 환불` : "없음",
      ],
      bearer,
      ["새 상품", "소비자에게 보냄", "소비자에게 보냄"],
    ];
  }
  const goods = formatWon(detail.passedGoodsAmount ?? refund.itemAmount);
  const initial = Math.min(refund.initialDeliveryFee, back);
  const fees: Array<[string, number]> = [
    ["뺀 반품 배송비", back - initial],
    ["뺀 최초 배송비", initial],
  ];
  const paid = refund.requestExpectedAmount;
  return [
    ["상품 금액", goods, goods],
    ...fees
      .filter(([, amount]) => amount > 0)
      .map(
        ([label, amount]): VerdictRow => [
          label,
          `−${formatWon(amount)}`,
          "없음",
        ]
      ),
    [
      "소비자가 받는 돈",
      <>
        {formatWon(paid)}
        {detail.refundExecutedAt && (
          <SubLine>{formatMonthDay(detail.refundExecutedAt)} 환불함</SubLine>
        )}
      </>,
      <>
        {formatWon(paid + back)}
        <SubLine>{formatWon(back)}을 더 환불</SubLine>
      </>,
    ],
  ];
}

/** 값 아래 12px 회색 한 줄 */
function SubLine(props: { children: ReactNode }) {
  return (
    <span className="block text-[12px] font-normal text-sz-n-600">
      {props.children}
    </span>
  );
}

function rejectRows(detail: ClaimDetail): Array<VerdictRow> {
  const { reshipFee, type } = detail.claim.summary;
  const back = detail.disputePreview?.total ?? 0;
  const isPaid = reshipFee?.status === "PAID";
  // 교환은 미리 낸 배송비로 원래 상품을 돌려보낸다
  const isCovered = reshipFee?.status === "COVERED";
  const isExchange = type === "EXCHANGE";
  const refund = detail.disputeRefundAmount ?? 0;
  const goods = detail.claim.summary.orderItems.reduce(
    (sum, item) => sum + item.price * item.claimedQuantity,
    0
  );
  const option = detail.claim.summary.optionName;
  return [
    [
      "소비자에게 환불",
      "0원",
      isExchange && refund > goods ? (
        <>
          {formatWon(refund)}
          <SubLine>
            상품 {goods.toLocaleString()} + 교환 배송비{" "}
            {(refund - goods).toLocaleString()}
          </SubLine>
        </>
      ) : (
        formatWon(refund)
      ),
    ],
    ...(back > 0
      ? [["돌려주는 배송비", "0원", formatWon(back)] as VerdictRow]
      : []),
    [
      isExchange ? "소비자가 낼 돈" : "소비자가 낼 재발송비",
      isCovered ? (
        <>
          없음
          <SubLine>낸 교환 배송비로 보냄</SubLine>
        </>
      ) : reshipFee ? (
        `${formatWon(reshipFee.amount)}${isPaid ? " · 이미 냄" : ""}`
      ) : (
        "없음"
      ),
      isPaid ? "낸 돈을 돌려줌" : "없음",
    ],
    [
      "배송비 부담",
      detail.feeBearer === "SELLER" ? "브랜드" : "소비자",
      "브랜드",
    ],
    [
      "상품",
      isExchange
        ? `원래 상품${option ? `(${option})` : ""}을 다시 보냄`
        : reshipFee && !isPaid && !isCovered
          ? "결제하면 소비자에게 다시 보냄"
          : "소비자에게 다시 보냄",
      "브랜드가 보관",
    ],
  ];
}

/** 판정에 따라 달라지는 것 — 고르지 않은 쪽은 흐려진다 */
function VerdictTable(props: { detail: ClaimDetail; verdict: Verdict | null }) {
  const { detail, verdict } = props;
  const isFreight = isFreightDispute(detail);
  const rows = isFreight ? freightRows(detail) : rejectRows(detail);
  const tone = (side: Verdict) =>
    verdict === null
      ? undefined
      : verdict === side
        ? "font-semibold"
        : "text-sz-n-500";

  return (
    <DetailSection title="판정에 따라 달라지는 것">
      <table className="w-full table-fixed text-left text-[12px] tabular-nums">
        <thead>
          <tr className="[&>th]:border-b [&>th]:border-sz-n-200 [&>th]:pb-2 [&>th]:font-semibold">
            <th scope="col" className="w-[150px]" />
            <th scope="col" className={tone("KEEP")}>
              {isFreight ? "바뀐 사유를 유지하면" : "반려를 유지하면"}
            </th>
            <th scope="col" className={tone("ACCEPT")}>
              이의를 받아들이면
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, keep, accept]) => (
            <tr
              key={label}
              className="[&>*]:border-b [&>*]:border-sz-n-100 [&>*]:py-2.5"
            >
              <th scope="row" className="font-normal text-sz-n-600">
                {label}
              </th>
              <td className={tone("KEEP")}>{keep}</td>
              <td className={tone("ACCEPT")}>{accept}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </DetailSection>
  );
}

/** 배송비 정산 한 줄의 내용 */
function freightText(row: ClaimFreightRow) {
  return [
    row.collectFreight > 0 && `착불 배송비 ${formatWon(row.collectFreight)}`,
    row.prepaidFreight > 0 &&
      `소비자가 낸 배송비 ${formatWon(row.prepaidFreight)}`,
    row.initialFeeRestored > 0 &&
      `최초 배송비 ${formatWon(row.initialFeeRestored)}`,
    row.returnFeeRestored > 0 &&
      `반품 배송비 ${formatWon(row.returnFeeRestored)}`,
    row.settledVia === "BANK_TRANSFER" && "계좌로 보냄",
  ]
    .filter(Boolean)
    .join(" · ");
}

function InspectionSection(props: { detail: ClaimDetail }) {
  const { inspection } = props.detail.claim;
  if (!inspection) return null;
  // 통과 · 반려 · 사유 변경은 제자리에 따로 적는다
  const hasMore =
    inspection.autoReceived ||
    inspection.overturnFee !== null ||
    inspection.freight.length > 0;
  if (!hasMore) return null;
  return (
    <DetailSection title="검수">
      <KvList labelWidth={128}>
        {inspection.autoReceived && <KvRow label="입고 확인">자동</KvRow>}
        {inspection.overturnFee !== null && (
          <KvRow label="소비자 추가 결제">
            {formatWon(inspection.overturnFee)}
            <Note>재발송비 + 착불 배송비</Note>
          </KvRow>
        )}
        {inspection.freight.map((row, index) => (
          <KvRow key={`${row.trigger}-${index}`} label="배송비 정산">
            {row.direction === "CHARGE_CONSUMER"
              ? "소비자가 부담"
              : "소비자에게 돌려줌"}{" "}
            · {freightText(row)}
            <span className="block text-[12px] text-sz-n-600">
              브랜드 정산에 {row.signedAmount >= 0 ? "+" : "−"}
              {formatWon(Math.abs(row.signedAmount))}
            </span>
          </KvRow>
        ))}
      </KvList>
    </DetailSection>
  );
}

/** 상세 왼쪽 — 상품 · 브랜드와 소비자의 글 · 신청 내용 · 회수 · 환불 금액 */
export function ClaimMain(props: {
  detail: ClaimDetail;
  /** 브랜드 · 공구 · 소비자 링크에 쓰는 주문 상세 */
  order: AdminOrderDetail | undefined;
  verdict: Verdict | null;
  kind: ClaimTaskKind | null;
}) {
  const { detail, order, verdict, kind } = props;
  const { claim, dispute } = detail;
  const { rejection } = claim;
  const row = claim.summary;
  const { collection } = row;
  const group = order?.groups.find(
    (item) => item.deliveryGroupId === detail.deliveryGroupId
  );
  const [photos, setPhotos] = useState<Array<PhotoSide> | null>(null);

  const consumerPhotos = [
    ...(dispute?.imageUrls ?? []),
    ...claim.consumerAttachments,
  ];
  const openPhotos = (brandStart: number, consumerStart: number) =>
    setPhotos([
      {
        title: "브랜드 사진",
        urls: claim.sellerEvidences,
        start: brandStart,
      },
      { title: "소비자 사진", urls: consumerPhotos, start: consumerStart },
    ]);
  const isReturn = row.type === "RETURN";
  const isSettled = row.outcome !== null;
  const amounts = refundRows(detail);
  const isAccepted = isAcceptedRefund(detail);
  const isAllRejected =
    !isAccepted &&
    !!rejection &&
    (claim.refund?.requestExpectedAmount ?? 0) === 0;
  const isFreight = kind === "DISPUTE" && isFreightDispute(detail);
  const partner = splitPartner(detail);
  const payment = exchangeFeePayment(detail, order);
  const legalBasis =
    rejection?.legalBasis && LEGAL_BASIS_TEXT[rejection.legalBasis];
  /** 받은 송장이 없을 때 소비자가 쓸 택배사 — 처음 받은 택배사로 착불이다 */
  const receivedCarrier = collection?.trackingNumber
    ? null
    : (group?.shipping?.carrierLabel ?? null);
  /** 운영자가 대신 접수한 신청의 바탕이 된 문의 — 접수 전에 들어온 문의가 하나일 때만 안다 */
  const earlier = row.openedByOperator
    ? (order?.inquiries ?? []).filter(
        (item) => item.createdAt <= row.requestedAt
      )
    : [];
  const inquiry = earlier.length === 1 ? earlier[0] : null;
  const isOverturned = claim.inspection?.result === "REASON_OVERTURNED";
  const judged = row.dispute?.decidedAt ? row.dispute : null;
  const receivedAt = row.receivedAt;
  const passedAt =
    eventAt(detail, "INSPECTION_PASSED") ??
    eventAt(detail, "INSPECTION_AUTO_APPROVED");
  const isBeforeReceipt = row.stage === "INSPECTION" && !receivedAt;
  const fee = row.reshipFee;
  // 나뉜 상대가 반려된 쪽이면 「지금」에 따로 적는다
  const otherBoxClaims =
    partner && !rejection
      ? claim.sameBoxClaims.filter((item) => item !== partner)
      : claim.sameBoxClaims;
  /** 교환을 운영자가 환불할 때 — 낸 교환 배송비까지 돌려주면 금액이 맞는다 */
  const unansweredFee =
    (detail.unansweredRefundAmount ?? 0) -
    row.orderItems.reduce(
      (sum, item) => sum + item.price * item.claimedQuantity,
      0
    );

  const rejectSection = rejection && (
    <DetailSection title="브랜드 반려" action={formatEventTime(row.rejectedAt)}>
      <QuoteBox>
        {rejection.consumerMessage || "소비자에게 보낸 글이 없습니다"}
      </QuoteBox>
      <PhotoStrip
        urls={claim.sellerEvidences}
        label="브랜드 사진"
        onOpen={(index) => openPhotos(index, 0)}
      />
      <div className="mt-2.5">
        <KvList labelWidth={92}>
          <KvRow label="반려 사유">{row.rejectReasonLabel ?? "—"}</KvRow>
          <KvRow label="법적 근거">
            {legalBasis ? (
              <>
                {legalBasis[0]}
                <SubLine>{legalBasis[1]}</SubLine>
              </>
            ) : (
              (rejection.legalBasisLabel ?? "—")
            )}
          </KvRow>
          {rejection.splitFromClaimNumber && (
            <KvRow label="반려한 수량">
              {row.quantity}개
              <Note>{rejection.splitFromClaimNumber}에서 나뉨</Note>
            </KvRow>
          )}
          {rejection.faultChangedToSeller && (
            <KvRow label="배송비 부담">브랜드로 바뀜</KvRow>
          )}
          {claim.rejectDetail &&
            claim.rejectDetail !== rejection.consumerMessage && (
              <KvRow label="내부 메모">{claim.rejectDetail}</KvRow>
            )}
        </KvList>
      </div>
    </DetailSection>
  );

  const overturnSection = isOverturned && (
    <DetailSection
      title="브랜드 사유 변경"
      action={formatEventTime(eventAt(detail, "REASON_OVERTURNED"))}
    >
      <QuoteBox>
        {claim.inspection?.explanation || "소비자에게 보낸 글이 없습니다"}
      </QuoteBox>
      <PhotoStrip
        urls={claim.sellerEvidences}
        label="브랜드 사진"
        onOpen={(index) => openPhotos(index, 0)}
      />
      <div className="mt-2.5">
        <KvList labelWidth={92}>
          <KvRow label="소비자가 낸 사유">{row.reasonLabel}</KvRow>
          <KvRow label="바뀐 것">배송비를 소비자가 냄</KvRow>
        </KvList>
      </div>
    </DetailSection>
  );
  const brandSection = rejectSection || overturnSection;

  return (
    <DetailBody>
      <section className="pb-5 pt-[18px]">
        <DealHeading
          deal={
            group ?? {
              brandName: detail.brandName,
              marketId: null,
              groupBuyId: null,
              groupBuyTitle: null,
              creatorId: null,
              creatorName: null,
            }
          }
        />
        <ProductTable
          title={isReturn ? "반품할 상품" : "교환할 상품"}
          rows={row.orderItems
            .filter((item) => item.claimedQuantity > 0)
            .flatMap((item, index) => {
              const product = {
                key: `${index}`,
                name: item.productName,
                optionName: row.exchangeOptionName
                  ? `${item.optionName ?? "—"} → ${row.exchangeOptionName}`
                  : item.optionName,
                quantity: `${item.claimedQuantity}개`,
                amount: item.price * item.claimedQuantity,
                note:
                  item.orderedQuantity !== item.claimedQuantity
                    ? `주문한 ${item.orderedQuantity}개 가운데`
                    : undefined,
              };
              // 일부만 반려했으면 나뉜 쪽까지 두 줄 — 통과를 먼저 적는다
              if (!partner) return [product];
              const mine = {
                ...product,
                quantity: `${row.quantity}개`,
                amount: item.price * row.quantity,
                note: rejection ? "반려" : "통과",
              };
              const other = {
                ...product,
                key: `${index}-partner`,
                quantity: `${partner.quantity}개`,
                amount: item.price * partner.quantity,
                note: rejection ? "통과" : "반려",
              };
              return rejection ? [other, mine] : [mine, other];
            })}
        />
      </section>

      {brandSection &&
        (dispute ? (
          <TwoColumns>
            {brandSection}
            <DetailSection
              title="소비자 이의"
              action={formatEventTime(dispute.createdAt)}
            >
              <QuoteBox>{dispute.content}</QuoteBox>
              <PhotoStrip
                urls={consumerPhotos}
                label="소비자 사진"
                onOpen={(index) => openPhotos(0, index)}
              />
              <div className="mt-2.5">
                <KvList labelWidth={92}>
                  {!isOverturned && (
                    <KvRow label="처음 낸 사유">{row.reasonLabel}</KvRow>
                  )}
                  <KvRow label="1:1 문의">
                    <PanelLink to={inquiryPath(dispute.inquiryId)}>
                      {dispute.inquiryNumber ?? "문의 보기"}
                    </PanelLink>
                    {dispute.answered && (
                      <Note>답변 {formatEventTime(dispute.answeredAt)}</Note>
                    )}
                  </KvRow>
                </KvList>
              </div>
            </DetailSection>
          </TwoColumns>
        ) : (
          brandSection
        ))}

      {judged?.decisionReason && (
        <DetailSection title="운영자 판정">
          <QuoteBox>{judged.decisionReason}</QuoteBox>
          <div className="mt-2.5">
            <KvList labelWidth={92}>
              <KvRow label="결과">
                {judged.decision === "ACCEPTED"
                  ? "이의를 받아들임"
                  : isOverturned
                    ? "바뀐 사유 유지"
                    : "반려 유지"}
              </KvRow>
              <KvRow label="판정">
                {[formatEventTime(judged.decidedAt), judged.decidedByLabel]
                  .filter(Boolean)
                  .join(" · ")}
              </KvRow>
            </KvList>
          </div>
        </DetailSection>
      )}

      {kind === "DISPUTE" && <VerdictTable detail={detail} verdict={verdict} />}

      <DetailSection title="신청 내용">
        {claim.reasonDetail && <QuoteBox>{claim.reasonDetail}</QuoteBox>}
        {!dispute && (
          <PhotoStrip
            urls={consumerPhotos}
            label="소비자 사진"
            onOpen={(index) => openPhotos(0, index)}
          />
        )}
        {(claim.reasonDetail || (!dispute && consumerPhotos.length > 0)) && (
          <div className="h-2.5" />
        )}
        <KvList labelWidth={128}>
          <KvRow label="사유">{row.reasonLabel}</KvRow>
          <KvRow label="배송비 부담">{feeBearerText(detail)}</KvRow>
          <KvRow label="신청 일시">{formatFullDateTime(row.requestedAt)}</KvRow>
          {row.openedByOperator && (
            <KvRow label="접수한 사람">
              운영자{row.openReason && ` · ${row.openReason}`}
            </KvRow>
          )}
          {row.type === "EXCHANGE" && claim.reshipFeeCharged !== null && (
            <KvRow label="교환 배송비">
              {!claim.reshipFeeCharged ? (
                <>
                  없음<Note>브랜드 부담</Note>
                </>
              ) : fee?.status === "PAID" ? (
                <>
                  {formatWon(fee.amount)}
                  <Note>
                    소비자가 결제
                    {payment?.pgTxId && ` · ${payment.pgTxId}`}
                  </Note>
                </>
              ) : payment ? (
                <>
                  {formatWon(payment.amount)}
                  <Note>
                    소비자가 결제{payment.pgTxId && ` · ${payment.pgTxId}`}
                  </Note>
                </>
              ) : (
                "소비자가 결제"
              )}
            </KvRow>
          )}
          <KvRow label="주문">
            <PanelLink to={orderDetailPath(detail.orderId)}>
              {claim.orderNumber}
            </PanelLink>
          </KvRow>
          <KvRow label="소비자">
            {row.consumerName}{" "}
            {order && (
              <PanelLink to={consumerPath(order.consumer.userId)}>
                소비자 상세
              </PanelLink>
            )}
          </KvRow>
          {inquiry && (
            <KvRow label="1:1 문의">
              <PanelLink to={inquiryPath(inquiry.inquiryId)}>
                {inquiry.inquiryNumber ?? "문의 보기"}
              </PanelLink>
            </KvRow>
          )}
        </KvList>
      </DetailSection>

      <InspectionSection detail={detail} />

      <TwoColumns>
        <DetailSection title="회수">
          <KvList labelWidth={92}>
            <KvRow label="회수 송장">
              {collection?.trackingNumber ? (
                <InvoiceText
                  carrier={collection.carrier}
                  carrierLabel={collection.carrierLabel}
                  trackingNumber={collection.trackingNumber}
                />
              ) : (
                "소비자가 아직 입력하지 않음"
              )}
            </KvRow>
            {row.stage === "COLLECT_WAIT" && !isSettled && receivedCarrier && (
              <KvRow label="회수 방법">
                받았던 택배사로 착불<Note>{receivedCarrier}</Note>
              </KvRow>
            )}
            {collection?.lastTrackingAt && (
              <KvRow label="마지막 기록">
                {[
                  collection.lastTrackingLabel,
                  formatEventTime(collection.lastTrackingAt),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </KvRow>
            )}
            {collection?.arrivedAt && (
              <KvRow label="돌려받음">
                {formatEventTime(collection.arrivedAt)}
                <Note>
                  {kind === "INSPECTION"
                    ? "브랜드가 남긴 반품 주소"
                    : "배송 추적으로 확인"}
                </Note>
              </KvRow>
            )}
            {(receivedAt || isBeforeReceipt) && kind !== "INSPECTION" && (
              <KvRow label="브랜드 입고 확인">
                {receivedAt ? formatEventTime(receivedAt) : "아직 안 함"}
              </KvRow>
            )}
            {passedAt && (
              <KvRow label="검수">
                {formatEventTime(passedAt)}
                {partner ? (
                  <Note>
                    {row.quantity}개 통과 · {partner.quantity}개 반려
                  </Note>
                ) : (
                  <> 통과{isOverturned && <Note>사유를 바꿈</Note>}</>
                )}
              </KvRow>
            )}
            {otherBoxClaims.map((item) => (
              <KvRow key={item.claimId} label="같은 상자">
                <PanelLink to={claimDetailPath(item.claimId)}>
                  {item.claimNumber}
                </PanelLink>{" "}
                · {item.statusLabel}
                <span className="block text-[12px] text-sz-n-600">
                  {itemName(item)} {item.quantity}개
                </span>
              </KvRow>
            ))}
          </KvList>
        </DetailSection>
        {/* 뺀 배송비를 다투는 중에는 위의 「판정에 따라 달라지는 것」이 금액을 대신한다 */}
        {isFreight && isReturn ? null : isReturn &&
          amounts.length > 0 &&
          !isAllRejected ? (
          <DetailSection title="환불 금액">
            <AmountTable
              rows={amounts}
              totalLabel={
                isSettled && !(isAccepted && !detail.refundExecutedAt)
                  ? "환불"
                  : kind === "INSPECTION"
                    ? "통과하면 환불"
                    : "환불 예정"
              }
              total={
                isAccepted
                  ? amounts.reduce((sum, item) => sum + item.amount, 0)
                  : (claim.refund?.requestExpectedAmount ?? 0)
              }
            />
          </DetailSection>
        ) : detail.canRefundUnanswered && unansweredFee >= 0 ? (
          <DetailSection title="돌려줄 돈">
            <AmountTable
              rows={[
                {
                  label: "상품 금액",
                  amount: (detail.unansweredRefundAmount ?? 0) - unansweredFee,
                },
                ...(unansweredFee > 0
                  ? [
                      {
                        label: "교환 배송비",
                        note: "소비자가 낸 돈을 돌려줌",
                        amount: unansweredFee,
                      },
                    ]
                  : []),
              ]}
              totalLabel="운영자가 환불하면"
              total={detail.unansweredRefundAmount ?? 0}
            />
          </DetailSection>
        ) : isReturn ||
          row.stage === "INSPECTION" ||
          kind === "DISPUTE" ? null : (
          <DetailSection title="재발송">
            <KvList labelWidth={92}>
              <KvRow label="보낼 상품">
                {/* 검수 전에는 서버가 보낼 상품을 주지 않는다 — 바꿀 옵션으로 적는다 */}
                {row.shipLabel ??
                  [row.productName, row.exchangeOptionName ?? row.optionName]
                    .filter(Boolean)
                    .join(" / ")}
              </KvRow>
              <KvRow label="송장">
                {row.reshipTrackingNumber ? (
                  <InvoiceText
                    carrier={row.reshipCarrier}
                    carrierLabel={row.reshipCarrierLabel}
                    trackingNumber={row.reshipTrackingNumber}
                  />
                ) : (
                  "아직 등록되지 않음"
                )}
              </KvRow>
              {claim.result?.reshipDeliveredAt && (
                <KvRow label="도착">
                  {formatEventTime(claim.result.reshipDeliveredAt)}
                </KvRow>
              )}
            </KvList>
          </DetailSection>
        )}
      </TwoColumns>

      {/* 반품 반려로 원래 상품을 돌려보낼 때 */}
      {isReturn && row.reshipReason && (
        <DetailSection title="재발송">
          <KvList labelWidth={128}>
            <KvRow label="보내는 사유">
              {RESHIP_REASON_LABEL[row.reshipReason]}
            </KvRow>
            <KvRow label="보낼 상품">{row.shipLabel ?? row.productLabel}</KvRow>
            <KvRow label="송장">
              {row.reshipTrackingNumber ? (
                <InvoiceText
                  carrier={row.reshipCarrier}
                  carrierLabel={row.reshipCarrierLabel}
                  trackingNumber={row.reshipTrackingNumber}
                />
              ) : (
                "아직 등록되지 않음"
              )}
            </KvRow>
          </KvList>
        </DetailSection>
      )}

      {photos && <PhotoDialog sides={photos} onClose={() => setPhotos(null)} />}
    </DetailBody>
  );
}
