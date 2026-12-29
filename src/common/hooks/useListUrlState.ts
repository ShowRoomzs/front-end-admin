import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

/** 한 쪽에 보이는 개수 — 주소에 다른 값이 있으면 기본값으로 본다 */
export const PANEL_PAGE_SIZES = [20, 50, 100];

/** 고른 줄 ID가 들어가는 주소 이름 — `?sel=12` */
export const SELECTED_PARAM = "sel";

interface ListBase {
  keyword: string;
  page: number;
  size: number;
}

/**
 * 목록 화면의 탭 · 정렬 · 검색 · 쪽 · 고른 줄을 주소에 둔다. 주소가 유일한 원본이라
 * 뒤로 가거나 링크로 들어와도 같은 화면이 열린다. 기본값과 같은 것은 주소에 적지 않는다.
 *
 * `defaults`는 컴포넌트 밖 상수로 둔다. `useParams`와 달리 화면에 따로 들고 있는 값이 없다.
 */
export function useListUrlState<P extends ListBase>(defaults: P) {
  const [searchParams, setSearchParams] = useSearchParams();

  const params = useMemo(() => {
    const result: Record<string, string | number> = {};
    Object.entries(defaults).forEach(([key, initial]) => {
      const raw = searchParams.get(key);
      if (raw === null) {
        result[key] = initial as string | number;
      } else if (typeof initial === "number") {
        const value = Number(raw);
        const isValid =
          Number.isInteger(value) &&
          value > 0 &&
          (key !== "size" || PANEL_PAGE_SIZES.includes(value));
        result[key] = isValid ? value : initial;
      } else {
        result[key] = raw;
      }
    });
    return result as unknown as P;
  }, [defaults, searchParams]);

  const rawSelected = Number(searchParams.get(SELECTED_PARAM));
  const selectedParam =
    Number.isInteger(rawSelected) && rawSelected > 0 ? rawSelected : null;

  const write = useCallback(
    (patch: Record<string, unknown>, replace: boolean) => {
      // 렌더를 기다리지 않고 잇달아 바꿔도 앞의 변경이 남게 지금 주소에서 시작한다
      const next = new URLSearchParams(window.location.search);
      Object.entries(patch).forEach(([key, value]) => {
        if (
          value === null ||
          value === undefined ||
          value === (defaults as Record<string, unknown>)[key]
        ) {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      });
      setSearchParams(next, { replace });
    },
    [defaults, setSearchParams]
  );

  /** 탭 · 정렬 · 검색 · 개수를 바꾼다 — 1쪽 첫 줄로 돌아간다. `selected`를 주면 그 줄을 고른다 */
  const setParams = useCallback(
    (patch: Partial<P>, selected: number | null = null) =>
      write({ page: 1, ...patch, [SELECTED_PARAM]: selected }, false),
    [write]
  );

  /** 줄을 고른다 — 화살표로 옮길 때마다 뒤로 가기가 쌓이지 않게 주소만 바꿔 쓴다 */
  const select = useCallback(
    (id: number | null) => write({ [SELECTED_PARAM]: id }, true),
    [write]
  );

  return { params, selectedParam, setParams, select };
}
