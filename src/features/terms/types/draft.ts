/** 쓰던 새 버전 — 다른 문서를 봐도 남는다 */
export interface TermsDraft {
  /** 저장할 모양 그대로의 HTML. 비어 있으면 붙여 넣는 칸을 보인다 */
  html: string;
  /** 바깥에서 본문을 갈아 끼울 때(붙여 넣기 · 날짜 바꾸기) 편집 칸을 새로 그린다 */
  revision: number;
  /** 접두 `v` 없는 값 */
  versionNumber: string;
  isUnfavorable: boolean;
  /** `YYYY-MM-DD` — 고르기 전에는 빈 문자열 */
  effectiveDate: string;
  /** 개정 사유 — 소비자 이용약관 · 서비스 운영정책의 새 버전만 */
  revisionReason: string;
}
