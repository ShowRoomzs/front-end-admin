import { apiInstance } from "@/common/lib/apiInstance";
import { paramsToSearchParams } from "@/common/utils/paramsToSearchParams";
import { fileNameFromDisposition } from "@/features/settlement/utils/apiError";
import type { PageParams, PageResponse } from "@/common/types/page";
import type {
  AccountAccessReason,
  BrandInvoicePayload,
  CashReceiptOverdueItem,
  ClawbackListItem,
  PaidItem,
  RedistributePayload,
  SettlementDetail,
  SettlementListItem,
  SettlementListParams,
  SettlementListResponse,
  SettlementSummary,
  SettlementTodo,
  SettlementUpcoming,
  VerifyPayload,
} from "@/features/settlement/types";

/**
 * 어드민 정산 관리 — `/v1/admin/settlements`(백엔드 AdminSettlementController · 44 어드민 설계서 7절).
 *
 * - 목록은 탭 하나의 엔드포인트다 — 정산 탭은 정산 행, `EVIDENCE`는 증빙 문서 행,
 *   `CASH_RECEIPT_OVERDUE`는 현금영수증 미제출 행, `CLAWBACK`은 차감 행.
 * - 쓰기 3종(다시 보내기 · 확인 · 등록)은 갱신된 상세를 돌려준다. 실패 문구는 화면이 에러 코드로 직접 그리므로
 *   공용 토스트를 끈다(`suppressErrorToast`).
 * - 공구 쪽 `POST /admin/group-buys/{id}/settlement/confirm`은 폐기된 「운영자 확정」 흐름이라 쓰지 않는다.
 */
const BASE = "/admin/settlements";

/**
 * 고정 정렬 탭은 sort를 보내지 않는다(서버도 무시한다) — 증빙 탭은 「항목별」(EVIDENCE_TYPE)만 보낸다 ·
 * 증빙 탭은 검색을 받지 않는다 ·
 * 브랜드 · 인플루언서 필터(`marketId` · `creatorId`)는 서버가 정산 탭 · 현금영수증 미제출 탭에만 건다 — 증빙 · 차감 탭에는 보내지 않는다.
 */
function listQuery(params: SettlementListParams): URLSearchParams {
  const partyFilter = params.tab !== "EVIDENCE" && params.tab !== "CLAWBACK";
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

  /** 처리할 일 — 지급 실패 → 기한이 이른 순 */
  getTodos: async (params: PageParams & { marketId?: number }) => {
    const { data } = await apiInstance.get<PageResponse<SettlementTodo>>(
      `${BASE}/todo`,
      { params }
    );
    return data;
  },

  /** 지급할 정산 — 지급일별 묶음 */
  getUpcoming: async () => {
    const { data } = await apiInstance.get<SettlementUpcoming>(
      `${BASE}/upcoming`
    );
    return data;
  },

  /** 지급 내역 — 최근에 지급한 순 */
  getPaid: async (params: PageParams) => {
    const { data } = await apiInstance.get<PageResponse<PaidItem>>(
      `${BASE}/paid`,
      { params }
    );
    return data;
  },

  /** 전체 기간 검색 — 정산 · 공구 · 브랜드 · 인플루언서 · 주문 · 차감번호 */
  search: async (params: PageParams & { q: string }) => {
    const { data } = await apiInstance.get<PageResponse<SettlementListItem>>(
      `${BASE}/search`,
      { params }
    );
    return data;
  },

  getSettlementList: async (params: SettlementListParams) => {
    const { data } = await apiInstance.get<
      SettlementListResponse<SettlementListItem>
    >(BASE, { params: listQuery(params) });
    return data;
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

  /** 다시 보내기 — 확정 금액 그대로 결제대행사에 다시 보내라고 한다(다시 계산하지 않음) */
  redistribute: async (settlementId: number, payload: RedistributePayload) => {
    const { data } = await apiInstance.post<SettlementDetail>(
      `${BASE}/${settlementId}/payouts/${payload.payoutId}/redistribute`,
      { accountSource: payload.accountSource },
      { suppressErrorToast: true }
    );
    return data;
  },

  /** 지급 완료 처리 — 결제대행사가 직접 보낸 것을 남긴다. 돈은 나가지 않는다 */
  completePayout: async (
    settlementId: number,
    payoutId: number,
    data: { remittedOn: string; reference: string }
  ) => {
    await apiInstance.post(
      `${BASE}/${settlementId}/payouts/${payoutId}/manual-complete`,
      data,
      { suppressErrorToast: true }
    );
  },

  /** 현금영수증 요청 — 인플루언서의 운영팀 채널로 보낸다(500자) */
  requestReceipt: async (
    settlementId: number,
    documentId: number,
    message: string
  ) => {
    await apiInstance.post(
      `${BASE}/${settlementId}/tax-documents/${documentId}/cash-receipt-request`,
      { message },
      { suppressErrorToast: true }
    );
  },

  /** 청구 완료 처리 */
  claimClawback: async (
    clawbackNumber: string,
    data: { claimedOn: string; method: string }
  ) => {
    await apiInstance.post(`${BASE}/clawbacks/${clawbackNumber}/claim`, data, {
      suppressErrorToast: true,
    });
  },

  /** 입금 완료 처리 */
  recoverClawback: async (clawbackNumber: string, depositedOn: string) => {
    await apiInstance.post(
      `${BASE}/clawbacks/${clawbackNumber}/recovered`,
      { depositedOn },
      { suppressErrorToast: true }
    );
  },

  /** 계좌번호 보기 — 10분 동안. 누가 왜 봤는지 남는다 */
  unmask: async (settlementId: number, reason: AccountAccessReason) => {
    const { data } = await apiInstance.post<SettlementDetail>(
      `${BASE}/${settlementId}/privacy-unmask`,
      { reason }
    );
    return data;
  },

  lock: async (settlementId: number) => {
    await apiInstance.post(`${BASE}/${settlementId}/privacy-lock`, undefined, {
      suppressErrorToast: true,
    });
  },

  /** 인플루언서 세금계산서 확인 — 승인 / 반려(사유 문장) · 승인번호는 선택(백엔드 12-20) */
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

  /** 브랜드 세금계산서 등록(multipart) — 정상 등록 뒤에는 다시 부르지 않는다 */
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
