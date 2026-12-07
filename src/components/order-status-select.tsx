"use client";

import { useTransition } from "react";
import { updateOrderStatus } from "@/actions/orders";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/types";

export function OrderStatusSelect({
  orderId,
  status,
}: {
  orderId: string;
  status: OrderStatus;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <select
      value={status}
      disabled={pending}
      onChange={(e) => {
        const next = e.target.value;
        startTransition(async () => {
          await updateOrderStatus(orderId, next);
        });
      }}
      className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
    >
      {ORDER_STATUSES.map((item) => (
        <option key={item.value} value={item.value}>
          {item.label}
        </option>
      ))}
    </select>
  );
}
