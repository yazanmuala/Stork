import { type OrderItem } from "@/lib/types";

export function computeOrderTotals(items: OrderItem[]) {
  const total_price = items.reduce(
    (sum, item) => sum + Number(item.unit_price) * Number(item.quantity),
    0,
  );
  const total_cost = items.reduce(
    (sum, item) => sum + Number(item.unit_cost) * Number(item.quantity),
    0,
  );
  return {
    total_price,
    total_cost,
    profit: total_price - total_cost,
  };
}

/** Business "today" start in Asia/Amman as ISO string. */
export function startOfTodayAmmanIso(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Amman",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;
  // Approximate Amman offset (+03:00 most of the year; good enough for day buckets)
  return `${year}-${month}-${day}T00:00:00+03:00`;
}

export function todayKeyAmman(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Amman",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
