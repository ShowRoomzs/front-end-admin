/* 최근 본 주문 5건 — 이 브라우저에 주문번호만 둔다. 로그아웃하면 지운다(`useLogout`) */
const STORAGE_KEY = "admin-recent-orders";
const MAX_COUNT = 5;

export interface RecentOrder {
  orderId: number;
  orderNumber: string;
}

export function readRecentOrders(): Array<RecentOrder> {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "[]"
    );
    return Array.isArray(saved) ? (saved as Array<RecentOrder>) : [];
  } catch {
    return [];
  }
}

export function rememberOrder({ orderId, orderNumber }: RecentOrder) {
  const rest = readRecentOrders().filter((item) => item.orderId !== orderId);
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([{ orderId, orderNumber }, ...rest].slice(0, MAX_COUNT))
    );
  } catch {
    // 저장소가 막힌 브라우저면 최근 본 주문만 없다
  }
}

export function clearRecentOrders() {
  localStorage.removeItem(STORAGE_KEY);
}
