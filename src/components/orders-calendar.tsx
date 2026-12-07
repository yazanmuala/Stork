"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import {
  buildMonthGrid,
  formatDayLabel,
  monthLabel,
  toDateKey,
  type CalendarOrder,
} from "@/lib/calendar";
import { type Package, type Product } from "@/lib/types";
import { formatCurrency, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OrderShippingFields } from "@/components/order-shipping-fields";
import { OrderStatusSelect } from "@/components/order-status-select";
import { DeleteOrderButton } from "@/components/delete-order-button";
import { CalendarAddForm } from "@/components/calendar-add-form";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function OrderCard({ order }: { order: CalendarOrder }) {
  const cancelled = order.status === "cancelled";

  return (
    <li
      className={cn(
        "rounded-xl border border-slate-200 bg-white p-4",
        cancelled && "opacity-60",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-slate-900">
            {order.customer_name}
            {order.is_preview ? (
              <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                Preview
              </span>
            ) : null}
          </p>
          <p className="text-sm text-slate-600">{order.customer_phone}</p>
          {order.location ? (
            <p className="mt-1 inline-flex items-center gap-1 text-sm text-teal-800">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              {order.location}
            </p>
          ) : (
            <p className="mt-1 text-sm text-amber-700">No location set</p>
          )}
          {order.customer_address ? (
            <p className="mt-1 text-sm text-slate-500">{order.customer_address}</p>
          ) : null}
          <p className="mt-2 text-sm text-slate-700">{order.item_summary}</p>
          {order.note ? (
            <p className="mt-1 text-xs text-slate-500">Note: {order.note}</p>
          ) : null}
          <p className="mt-1 text-xs text-slate-500">
            {formatCurrency(order.total_price)} · {order.source}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusSelect orderId={order.id} status={order.status} />
          <DeleteOrderButton id={order.id} />
          <Button asChild variant="outline" size="sm">
            <Link href={`/orders#order-${order.id}`}>Orders</Link>
          </Button>
        </div>
      </div>
      <div className="mt-3">
        <OrderShippingFields
          orderId={order.id}
          sendOn={order.send_on}
          location={order.location}
        />
      </div>
    </li>
  );
}

export function OrdersCalendar({
  orders,
  packages,
  products,
}: {
  orders: CalendarOrder[];
  packages: Pick<Package, "id" | "name">[];
  products: Pick<Product, "id" | "name" | "cost" | "selling_price">[];
}) {
  const today = toDateKey(new Date());
  const initial = new Date();
  const [year, setYear] = useState(initial.getFullYear());
  const [monthIndex, setMonthIndex] = useState(initial.getMonth());
  const [selectedDay, setSelectedDay] = useState<string>(today);

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarOrder[]>();
    for (const order of orders) {
      if (!order.send_on || order.status === "cancelled") continue;
      const list = map.get(order.send_on) ?? [];
      list.push(order);
      map.set(order.send_on, list);
    }
    return map;
  }, [orders]);

  const unscheduled = useMemo(
    () => orders.filter((o) => !o.send_on && o.status !== "cancelled"),
    [orders],
  );

  const cells = buildMonthGrid(year, monthIndex);
  const dayOrders = byDay.get(selectedDay) ?? [];

  function shiftMonth(delta: number) {
    const next = new Date(year, monthIndex + delta, 1);
    setYear(next.getFullYear());
    setMonthIndex(next.getMonth());
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
          <CardTitle className="text-base">{monthLabel(year, monthIndex)}</CardTitle>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const now = new Date();
                setYear(now.getFullYear());
                setMonthIndex(now.getMonth());
                setSelectedDay(toDateKey(now));
              }}
            >
              Today
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-500">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((key, index) => {
              if (!key) {
                return <div key={`empty-${index}`} className="min-h-20" />;
              }
              const dayOrdersForCell = byDay.get(key) ?? [];
              const isSelected = key === selectedDay;
              const isToday = key === today;
              const count = dayOrdersForCell.length;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedDay(key)}
                  className={cn(
                    "flex min-h-20 flex-col rounded-xl border p-1.5 text-left transition-colors",
                    isSelected
                      ? "border-teal-600 bg-teal-50"
                      : "border-slate-200 bg-white hover:border-teal-300 hover:bg-slate-50",
                    isToday && !isSelected && "ring-1 ring-teal-500/40",
                  )}
                >
                  <span
                    className={cn(
                      "text-xs font-semibold tabular-nums",
                      isSelected ? "text-teal-800" : "text-slate-700",
                    )}
                  >
                    {Number(key.slice(-2))}
                  </span>
                  {count > 0 ? (
                    <div className="mt-1 space-y-0.5 overflow-hidden">
                      <p className="text-[10px] font-medium text-teal-700">
                        {count} order{count === 1 ? "" : "s"}
                      </p>
                      {dayOrdersForCell.slice(0, 2).map((order) => (
                        <p
                          key={order.id}
                          className="truncate text-[10px] text-slate-600"
                        >
                          {order.location || order.customer_name}
                        </p>
                      ))}
                      {count > 2 ? (
                        <p className="text-[10px] text-slate-400">
                          +{count - 2} more
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {formatDayLabel(selectedDay)}
          </CardTitle>
          <p className="text-sm text-slate-500">
            {dayOrders.length === 0
              ? "No shipments scheduled this day."
              : `${dayOrders.length} shipment${dayOrders.length === 1 ? "" : "s"} to customer.`}
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {dayOrders.length === 0 ? null : (
            <ul className="space-y-3">
              {dayOrders.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <CalendarAddForm
        key={selectedDay}
        packages={packages}
        products={products}
        defaultSendOn={selectedDay}
      />

      {unscheduled.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Unscheduled</CardTitle>
            <p className="text-sm text-slate-500">
              Orders without a ship-to-customer date — assign one below.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            <ul className="space-y-3">
              {unscheduled.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
