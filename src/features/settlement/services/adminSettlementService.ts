import { apiInstance } from "@/common/lib/apiInstance";
import { paramsToSearchParams } from "@/common/utils/paramsToSearchParams";
import { fileNameFromDisposition } from "@/features/settlement/utils/apiError";
import {
  LEGACY_RESIDENT_NUMBER_MISSING,
  PARTY_FILTER_TABS,
} from "@/features/settlement/constants/params";
import type {
  BrandInvoicePayload,
  CashReceiptOverdueItem,
  ClawbackListItem,
  EvidenceListItem,
  RedistributePayload,
  SettlementDetail,
  SettlementListItem,
  SettlementListParams,
  SettlementListResponse,
  SettlementSummary,
  VerifyPayload,
} from "@/features/settlement/types";

/**
 * 어드민 정산 관리 — `/v1/admin/settlements`(백엔드 AdminSettlementController · 44 어드민 설계서 7절).
 *
 * - 목록은 탭 하나의 엔드포인트다 — 정산 탭은 정산 행, `EVIDENCE`는 증빙 문서 행,
 *   `CASH_RECEIPT_OVERDUE`는 현금영수증 미제출 행, `CLAWBACK`은 차감 행.
 * - 쓰기 3종(M3 · M4 · M5)은 갱신된 상세를 돌려준다. 실패 문구는 화면이 에러 코드로 직접 그리므로
 *   공용 토스트를 끈다(`suppressErrorToast`).
 * - 공구 쪽 `POST /admin/group-buys/{id}/settlement/confirm`은 폐기된 「운영자 확정」 흐름이라 쓰지 않는다.
 *
 * 전부 개발 서버에 배포됐다(백엔드 58 · 2026-11-03 확인) — DEV 목업 없이 늘 실호출한다.
 */
const BASE = "/admin/settlements";

/**
 * 기-12 — 옛 서버가 내리던 「주민번호 미등록」 가상 행을 걸러 낸다. 건수 · 지급 보류 수도 그만큼 뺀다
 * (이 페이지에서 걸러 낸 만큼만 — 증빙 탭은 기한순이라 가상 행(기한 없음)은 끝 페이지에 몰린다).
 * 지금 서버는 내리지 않으므로 아무것도 빠지지 않는다 — 옛 데이터 방어로만 둔다.
 */
function withoutLegacyEvidence(
  data: SettlementListResponse<EvidenceListItem>
): SettlementListResponse<EvidenceListItem> {
  const content = data.content.filter(
    (row) => (row.type as string) !== LEGACY_RESIDENT_NUMBER_MISSING
  );
  const removed = data.content.length - content.length;
  if (removed === 0) return data;
  const minus = (value: number | undefined) =>
    value === undefined ? undefined : Math.max(0, value - removed);
  return {
    ...data,
    content,
    pageInfo: {
      ...data.pageInfo,
      totalResults: Math.max(0, data.pageInfo.totalResults - removed),
    },
    toolbar: data.toolbar && {
      ...data.toolbar,
      count: minus(data.toolbar.count),
      payoutBlockedCount: minus(data.toolbar.payoutBlockedCount),
    },
  };
}

/**
 * 고정 정렬 탭은 sort를 보내지 않는다(서버도 무시한다) — 증빙 탭은 「항목별」(EVIDENCE_TYPE)만 보낸다 ·
 * 증빙 탭은 검색을 받지 않는다 ·
 * 브랜드 · 인플루언서 필터(`marketId` · `creatorId`)는 서버가 정산 탭 · 현금영수증 미제출 탭에만 건다 — 증빙 · 차감 탭에는 보내지 않는다.
 */
function listQuery(params: SettlementListParams): URLSearchParams {
  const partyFilter = PARTY_FILTER_TABS.includes(params.tab);
  return paramsToSearchParams({
    tab: params.tab,
    keyword: params.tab === "EVIDENCE" ? "" : params.keyword.trim(),
    marketId: partyFilter ? params.marketId : "",
    creatorId: partyFilter ? params.creatorId : "",
    sort:
      params.tab === "ALL" ||
      (params.tab === "EVIDENCE" && params.sort === "EVIDENCE_TYPE")
        ? params.sort
        : "",
    page: params.page,
    size: params.size,
  });
}

export const adminSettlementService = {
  /** 탭 숫자 · GNB 배지 — 검색 조건과 무관한 전체 기준 */
  getSummary: async () => {
    const { data } = await apiInstance.get<SettlementSummary>(
      `${BASE}/summary`
    );
    return data;
  },

  getSettlementList: async (params: SettlementListParams) => {
    const { data } = await apiInstance.get<
      SettlementListResponse<SettlementListItem>
    >(BASE, { params: listQuery(params) });
    return data;
  },

  getEvidenceList: async (params: SettlementListParams) => {
    const { data } = await apiInstance.get<
      SettlementListResponse<EvidenceListItem>
    >(BASE, { params: listQuery({ ...params, tab: "EVIDENCE" }) });
    return withoutLegacyEvidence(data);
  },

  /** 현금영수증 미제출(12.22 S-4 ⑦) — 검색 · 브랜드 · 인플루언서 필터를 모두 받는다 · 오래 지난 순 고정 */
  getCashReceiptOverdueList: async (params: SettlementListParams) => {
    const { data } = await apiInstance.get<
      SettlementListResponse<CashReceiptOverdueItem>
    >(BASE, {
      params: listQuery({ ...params, tab: "CASH_RECEIPT_OVERDUE" }),
    });
    return data;
  },

  getClawbackList: async (params: SettlementListParams) => {
    const { data } = await apiInstance.get<
      SettlementListResponse<ClawbackListItem>
    >(BASE, { params: listQuery({ ...params, tab: "CLAWBACK" }) });
    return data;
  },

  getDetail: async (settlementId: number) => {
    const { data } = await apiInstance.get<SettlementDetail>(
      `${BASE}/${settlementId}`,
      // 없는 정산(404)은 화면이 「찾을 수 없습니다」로 그린다
      { suppressErrorToast: true }
    );
    return data;
  },

  /** 정산 명세(xlsx) — 확정 전이면 409 SETTLEMENT_STATEMENT_NOT_READY */
  downloadStatement: async (settlementId: number) => {
    const { data } = await apiInstance.get<Blob>(
      `${BASE}/${settlementId}/statement.xlsx`,
      { responseType: "blob", suppressErrorToast: true }
    );
    return data;
  },

  /**
   * 증빙 [보기](어-23) — 정산 상세 `taxDocuments[]` 한 건의 파일(PDF). 파일이 없으면 409
   * SETTLEMENT_TAX_INVOICE_NOT_ISSUED · 다른 정산의 문서면 404. 파일명은 헤더 값(못 읽으면 null)이다.
   */
  downloadTaxDocument: async (settlementId: number, documentId: number) => {
    const response = await apiInstance.get<Blob>(
      `${BASE}/${settlementId}/tax-documents/${documentId}/download`,
      { responseType: "blob", suppressErrorToast: true }
    );
    const disposition = response.headers["content-disposition"];
    return {
      blob: response.data,
      fileName: fileNameFromDisposition(
        typeof disposition === "string" ? disposition : null
      ),
    };
  },

  /**
   * 원천세 신고 자료(xlsx · 월 `YYYY-MM`) — 주민등록번호가 들어 있어 서버가 내려받을 때마다 반출 기록을 남긴다.
   */
  downloadWithholdingReport: async (month: string) => {
    const { data } = await apiInstance.get<Blob>(`${BASE}/withholding-report`, {
      params: { month },
      responseType: "blob",
      suppressErrorToast: true,
    });
    return data;
  },

  /** M3 재분배 — 확정 금액 그대로 PG에 다시 지시한다(재계산 없음) */
  redistribute: async (settlementId: number, payload: RedistributePayload) => {
    const { data } = await apiInstance.post<SettlementDetail>(
      `${BASE}/${settlementId}/payouts/${payload.payoutId}/redistribute`,
      { accountSource: payload.accountSource },
      { suppressErrorToast: true }
    );
    return data;
  },

  /** M4 사업자 세금계산서 확인 — 승인 / 반려(사유 문장) · 승인번호는 선택(백엔드 12-20) */
  verifyTaxInvoice: async (settlementId: number, payload: VerifyPayload) => {
    const { data } = await apiInstance.post<SettlementDetail>(
      `${BASE}/${settlementId}/tax-documents/${payload.documentId}/verify`,
      {
        result: payload.result,
        rejectReason: payload.rejectReason ?? null,
        approvalNumber: payload.approvalNumber ?? null,
      },
      { suppressErrorToast: true }
    );
    return data;
  },

  /** M5 브랜드 세금계산서 발행본 등록(multipart) — 정상 등록 뒤에는 다시 부르지 않는다 */
  issueBrandInvoice: async (
    settlementId: number,
    payload: BrandInvoicePayload
  ) => {
    const form = new FormData();
    form.append("file", payload.file);
    form.append("approvalNumber", payload.approvalNumber);
    form.append("issuedDate", payload.issuedDate);
    const { data } = await apiInstance.post<SettlementDetail>(
      `${BASE}/${settlementId}/tax-documents/${payload.documentId}/issue`,
      form,
      { suppressErrorToast: true }
    );
    return data;
  },
};
