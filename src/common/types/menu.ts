export interface MenuItem {
  id: string;
  label: string;
  path?: string;
  /** 본문 h1으로 쓸 제목. 생략하면 label을 그대로 쓴다 */
  pageTitle?: string;
  /** 상위 메뉴 우측 숫자(처리할 일의 수). 값이 없으면 렌더링하지 않는다 */
  badge?: number;
  /** 실패나 기한을 넘긴 일이 있는 메뉴 — 이때만 숫자를 빨강으로 그린다 */
  urgent?: boolean;
  /** 하위 메뉴 우측 회색 숫자(처리할 일의 수). 값이 없으면 렌더링하지 않는다 */
  count?: number;
  children?: Array<MenuItem>;
}

export interface MenuConfig {
  menuType: string;
  groups: Array<MenuItem>;
}
