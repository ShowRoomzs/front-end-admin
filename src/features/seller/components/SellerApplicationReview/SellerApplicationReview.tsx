import {
  formatDateTimeShort,
} from "@/common/utils/formatDate";
import DocumentReader from "@/features/review/components/document/DocumentReader";
import DocumentThumb, {
  DocumentMissing,
} from "@/features/review/components/document/DocumentThumb";
import { DeadlineText } from "@/features/review/components/ReviewList";
import {
  PreviousRejectionNote,
  ReviewBody,
  ReviewColumns,
  ReviewFields,
  ReviewHead,
  ReviewHistory,
  ReviewNote,
  ReviewReason,
  ReviewSection,
  ReviewStatusChip,
  type ReviewField,
  type ReviewHistoryItem,
} from "@/features/review/components/ReviewParts";
import {
  REVIEW_BTN,
  REVIEW_BTN_DANGER,
  REVIEW_BTN_PRIMARY,
} from "@/features/review/constants/style";
import type { useReviewNavigation } from "@/features/review/hooks/useReviewNavigation";
import { useReviewProcess } from "@/features/review/hooks/useReviewProcess";
import type { ReviewDocument, ReviewTab } from "@/features/review/types";
import type { ReviewDeadline } from "@/features/review/utils/deadline";
import ApplicationApprovalModal from "@/features/seller/components/ApplicationApprovalModal/ApplicationApprovalModal";
import ApplicationRejectionModal from "@/features/seller/components/ApplicationRejectionModal/ApplicationRejectionModal";
import { SELLER_REJECTION_REASON_LABELS } from "@/features/seller/constants/params";
import {
  SELLER_REGISTRATION_DETAIL_QUERY_KEY,
  SELLER_REGISTRATION_LIST_QUERY_KEY,
} from "@/features/seller/constants/queryKey";
import { useGetSellerApplicationRow } from "@/features/seller/hooks/useGetSellerApplicationRow";
import {
  sellerService,
  type SellerRegistrationDetailInfo,
  type SellerRegistrationInfo,
} from "@/features/seller/services/sellerService";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

/** 통신판매업신고증 없이 신청할 수 있는 사업자 구분 — 서버 값이 평문이다 */
const SIMPLIFIED_TAXPAYER = "간이과세자";

/** 이미 처리된 신청 — 백엔드 AdminService.updateAdminStatus */
const STALE_CODES = ["ACCOUNT_NOT_PENDING"];

type Dialog = "approve" | "reject" | null;

const join = (...values: Array<string | null | undefined>) =>
  values.filter(Boolean).join(" · ");

function toHistory(
  detail: SellerRegistrationDetailInfo
): Array<ReviewHistoryItem> {
  const processor = detail.processorLoginId;
  const items = (detail.processingHistory ?? []).flatMap((item) => {
    const at = item.processedAt;
    if (item.type === "APPLICATION_REJECTED") {
      // 반려와 파기는 서버에서 한 번에 일어나지만 이력은 한 건으로 온다
      return [
        { at, text: join("반려", processor) },
        { at, text: "신청 정보 파기" },
      ];
    }
    return [
      {
        at,
        text:
          item.type === "APPLICATION_APPROVED"
            ? join("승인", processor)
            : "신청 접수",
      },
    ];
  });
  // 서버는 접수 → 처리 순으로 준다. 화면은 최신순
  return items.reverse();
}

/** 오른쪽 신청 내용 — 신청 하나 */
export default function SellerApplicationReview(props: {
  detail: SellerRegistrationDetailInfo;
  /** 왼쪽 목록에 있는 같은 신청 */
  loadedRow: SellerRegistrationInfo | undefined;
  deadline: ReviewDeadline | null;
  tab: ReviewTab;
  pendingIds: Array<number>;
  removePending: (id: number) => Promise<void>;
  navigation: ReturnType<typeof useReviewNavigation>;
}) {
  const {
    detail,
    loadedRow,
    deadline,
    tab,
    pendingIds,
    removePending,
    navigation,
  } = props;

  const [dialog, setDialog] = useState<Dialog>(null);
  const [documentIndex, setDocumentIndex] = useState<number | null>(null);
  const row = useGetSellerApplicationRow(detail, loadedRow);

  // 서류를 닫으면 눌렀던 썸네일로 포커스를 돌려준다
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const openedFromRef = useRef<number | null>(null);
  useEffect(() => {
    if (documentIndex === null && openedFromRef.current !== null) {
      thumbRefs.current[openedFromRef.current]?.focus();
      openedFromRef.current = null;
    }
  }, [documentIndex]);

  const { isSubmitting, process } = useReviewProcess({
    id: detail.applicationId,
    tab,
    pendingIds,
    removePending,
    navigation,
    queryKeys: [
      SELLER_REGISTRATION_LIST_QUERY_KEY,
      SELLER_REGISTRATION_DETAIL_QUERY_KEY,
    ],
    staleCodes: STALE_CODES,
    staleMessage: "이미 처리된 신청입니다.",
    onSettled: () => setDialog(null),
  });

  const isPending = detail.status === "PENDING";
  const code = `BRD-${detail.applicationId}`;
  const submitted = `${formatDateTimeShort(detail.applicationDate)} 신청`;
  const processed = `${formatDateTimeShort(detail.processedDate)} ${detail.status === "APPROVED" ? "승인" : "반려"}`;

  if (detail.status === "REJECTED") {
    return (
      <>
        <ReviewHead
          name={detail.marketName}
          chip={<ReviewStatusChip tone="closed">반려</ReviewStatusChip>}
          meta={join(code, submitted, processed, detail.processorLoginId)}
        />
        <ReviewBody>
          <ReviewNote>
            신청 정보와 제출 서류는 반려와 함께 파기했습니다. 사업자등록번호는
            되돌릴 수 없는 값으로만 1년 보관하고, 같은 번호로 다시 신청하면
            「이전 반려」로 표시합니다.
          </ReviewNote>
          {detail.rejectionReason && (
            <ReviewReason
              label="반려 사유"
              reason={
                SELLER_REJECTION_REASON_LABELS[detail.rejectionReason] ??
                detail.rejectionReason
              }
            >
              {detail.rejectionReasonDetail}
            </ReviewReason>
          )}
          <ReviewSection title="남은 정보">
            <ReviewFields
              fields={[
                { label: "브랜드명", value: detail.marketName },
                { label: "신청번호", value: code },
                { label: "통지", value: "이메일로 반려 사유 전달" },
                {
                  label: "다시 신청",
                  value: "같은 이메일로 바로 가능 · 새 신청으로 접수",
                },
              ]}
            />
          </ReviewSection>
          <ReviewHistory items={toHistory(detail)} />
        </ReviewBody>
      </>
    );
  }

  const isSimplified = detail.businessType === SIMPLIFIED_TAXPAYER;
  const address = [detail.businessAddress, detail.businessDetailAddress]
    .filter(Boolean)
    .join(", ");

  const slots = [
    {
      key: "businessLicense",
      label: "사업자등록증",
      url: detail.businessLicenseImageUrl,
    },
    {
      key: "mailOrderLicense",
      label: "통신판매업신고증",
      url: detail.mailOrderLicenseImageUrl,
      missingNote: isSimplified ? SIMPLIFIED_TAXPAYER : undefined,
    },
    { key: "bankBook", label: "통장 사본", url: detail.bankBookImageUrl },
  ];
  const documents: Array<ReviewDocument> = slots.flatMap((slot) =>
    slot.url ? [{ key: slot.key, label: slot.label, url: slot.url }] : []
  );

  const companyName: ReviewField = {
    label: "상호명",
    value: detail.businessCompanyName,
  };
  const accountFields: Array<ReviewField> = [
    { label: "은행", value: detail.settlementBankName },
    { label: "예금주", value: detail.accountHolderName },
    // 통장 사본과 대조해야 하므로 가리지 않는다
    { label: "계좌번호", value: detail.accountNumber },
  ];
  const compareFields: Record<string, Array<ReviewField>> = {
    businessLicense: [
      { label: "사업자등록번호", value: detail.businessRegistrationNumber },
      companyName,
      { label: "대표자", value: detail.representativeName },
      { label: "업태 · 종목", value: detail.businessCategory },
      { label: "사업장 주소", value: address },
    ],
    mailOrderLicense: [
      { label: "신고번호", value: detail.mailOrderSalesNumber },
      companyName,
    ],
    bankBook: accountFields,
  };

  return (
    <>
      <ReviewHead
        name={detail.marketName}
        chip={
          isPending ? undefined : (
            <ReviewStatusChip tone="approved">승인</ReviewStatusChip>
          )
        }
        meta={
          isPending ? (
            <>
              {join(code, submitted)}
              {deadline && (
                <>
                  {" · "}
                  <DeadlineText deadline={deadline} />
                </>
              )}
            </>
          ) : (
            join(code, submitted, processed, detail.processorLoginId)
          )
        }
        actions={
          isPending ? (
            <>
              <button
                type="button"
                className={REVIEW_BTN_DANGER}
                onClick={() => setDialog("reject")}
              >
                반려
              </button>
              <button
                type="button"
                className={REVIEW_BTN_PRIMARY}
                onClick={() => setDialog("approve")}
              >
                승인
              </button>
            </>
          ) : (
            row?.marketId && (
              <Link to={`/market/list/${row.marketId}`} className={REVIEW_BTN}>
                브랜드 상세 보기
              </Link>
            )
          )
        }
      />

      {documentIndex !== null ? (
        <DocumentReader
          documents={documents}
          index={documentIndex}
          onIndexChange={setDocumentIndex}
          compareFields={compareFields}
          onClose={() => setDocumentIndex(null)}
          isPaused={dialog !== null}
        />
      ) : (
        <ReviewBody>
          <PreviousRejectionNote rejections={detail.previousRejections} />
          <ReviewSection title="제출 서류" note={`${documents.length}종`}>
            <div className="grid grid-cols-3 gap-4">
              {slots.map((slot) => {
                const index = documents.findIndex(
                  (document) => document.key === slot.key
                );
                return index < 0 ? (
                  <DocumentMissing
                    key={slot.key}
                    name={slot.label}
                    note={slot.missingNote}
                  />
                ) : (
                  <DocumentThumb
                    key={slot.key}
                    ref={(element) => {
                      thumbRefs.current[index] = element;
                    }}
                    document={documents[index]}
                    onOpen={() => {
                      openedFromRef.current = index;
                      setDocumentIndex(index);
                    }}
                  />
                );
              })}
            </div>
          </ReviewSection>
          <ReviewColumns>
            <ReviewSection title="사업자 정보">
              <ReviewFields
                fields={[
                  { label: "사업자 구분", value: detail.businessType },
                  companyName,
                  {
                    label: "사업자등록번호",
                    value: detail.businessRegistrationNumber,
                  },
                  {
                    label: "대표자",
                    value: join(
                      detail.representativeName,
                      detail.representativeContact
                    ),
                  },
                  { label: "업태 · 종목", value: detail.businessCategory },
                  !detail.mailOrderSalesNumber && isSimplified
                    ? {
                        label: "통신판매업",
                        value: "신고 안 함",
                        note: SIMPLIFIED_TAXPAYER,
                      }
                    : {
                        label: "통신판매업",
                        value: detail.mailOrderSalesNumber,
                      },
                  { label: "사업장 주소", value: address },
                ]}
              />
            </ReviewSection>
            <div className="flex flex-col gap-3.5">
              <ReviewSection title="정산 계좌">
                <ReviewFields fields={accountFields} />
              </ReviewSection>
              <ReviewSection title="기본 정보">
                <ReviewFields
                  fields={[
                    {
                      label: "담당자",
                      value: join(
                        detail.sellerName ?? row?.name,
                        row?.phoneNumber
                      ),
                    },
                    { label: "고객센터 전화", value: detail.csNumber },
                    { label: "계정 이메일", value: detail.email },
                    { label: "세금계산서 이메일", value: detail.taxEmail },
                  ]}
                />
              </ReviewSection>
            </div>
          </ReviewColumns>
          <ReviewHistory items={toHistory(detail)} />
        </ReviewBody>
      )}

      {dialog === "approve" && (
        <ApplicationApprovalModal
          marketName={detail.marketName}
          isSubmitting={isSubmitting}
          onClose={() => setDialog(null)}
          onApprove={() =>
            void process(
              () =>
                sellerService.updateSellerRegistrationStatus(detail.sellerId, {
                  status: "APPROVED",
                }),
              `${detail.marketName} 입점 신청을 승인했습니다.`
            )
          }
        />
      )}
      {dialog === "reject" && (
        <ApplicationRejectionModal
          marketName={detail.marketName}
          isSubmitting={isSubmitting}
          onClose={() => setDialog(null)}
          onReject={(reasonType, reasonDetail) =>
            void process(
              () =>
                sellerService.updateSellerRegistrationStatus(detail.sellerId, {
                  status: "REJECTED",
                  rejectionReasonType: reasonType,
                  rejectionReasonDetail: reasonDetail || undefined,
                }),
              `${detail.marketName} 입점 신청을 반려했습니다.`
            )
          }
        />
      )}
    </>
  );
}
