export interface MenuItem {
  id: string;
  /** 메뉴 이름 = 화면 제목 */
  label: string;
  path: string;
  /**
   * 화면이 제목 줄을 직접 그리지 않는다 — 셸이 메뉴 이름을 제목으로 그려 준다.
   * 새 화면(`PageTitleBar`를 쓰는 화면)으로 바꾸면 이 줄을 지운다.
   */
  isTitleInShell?: boolean;
}

export interface MenuGroup {
  id: string;
  /** 홈은 묶음 이름이 없다 */
  label?: string;
  items: Array<MenuItem>;
}

/** 메뉴 오른쪽 숫자 — 처리할 일의 수. 0이면 그리지 않는다 */
export interface MenuCount {
  count: number;
  /** 실패나 기한을 넘긴 일이 있으면 빨강 */
  isUrgent: boolean;
}
