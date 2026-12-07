import { type OrderItem, type OrderSource, type OrderStatus } from "@/lib/types";

export type CalendarOrder = {
  id: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string | null;
  note: string | null;
  send_on: string | null;
  location: string | null;
  source: OrderSource;
  is_preview: boolean;
  status: OrderStatus;
  order_items: OrderItem[];
  total_price: number;
  item_summary: string;
};

export function toDateKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatDayLabel(key: string) {
  return parseDateKey(key).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function monthLabel(year: number, monthIndex: number) {
  return new Date(year, monthIndex, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}

/** Build a 6×7 grid of date keys (or null padding) for a month. */
export function buildMonthGrid(year: number, monthIndex: number) {
  const first = new Date(year, monthIndex, 1);
  const startPad = first.getDay(); // 0 = Sunday
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (string | null)[] = [];

  for (let i = 0; i < startPad; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(toDateKey(new Date(year, monthIndex, day)));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  while (cells.length < 42) cells.push(null);

  return cells;
}

export function orderItemLabel(item: OrderItem) {
  if (item.packages?.name) return item.packages.name;
  if (item.products?.name) return item.products.name;
  if (item.product_id) return "Product";
  return "Package";
}

export function summarizeItems(items: OrderItem[]) {
  const parts = items.map(
    (item) => `${item.quantity}× ${orderItemLabel(item)}`,
  );
  if (parts.length <= 2) return parts.join(", ");
  return `${parts.slice(0, 2).join(", ")} +${parts.length - 2}`;
}
