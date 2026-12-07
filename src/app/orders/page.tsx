import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/utils";
import {
  ORDER_STATUSES,
  type OrderItem,
  type OrderWithItems,
} from "@/lib/types";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { OrderStatusSelect } from "@/components/order-status-select";
import { OrderShippingFields } from "@/components/order-shipping-fields";
import { DeleteOrderButton } from "@/components/delete-order-button";
import { Button } from "@/components/ui/button";

export default async function OrdersPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(
      `
      *,
      order_items (
        id,
        order_id,
        package_id,
        product_id,
        quantity,
        unit_price,
        unit_cost,
        packages ( id, name ),
        products ( id, name )
      )
    `,
    )
    .order("created_at", { ascending: false });

  const orders: OrderWithItems[] = (data ?? []).map((order) => {
    const items = (order.order_items ?? []) as OrderItem[];
    const total_price = items.reduce(
      (sum, item) => sum + Number(item.unit_price) * Number(item.quantity),
      0,
    );
    const total_cost = items.reduce(
      (sum, item) => sum + Number(item.unit_cost) * Number(item.quantity),
      0,
    );
    return {
      ...(order as Omit<
        OrderWithItems,
        "order_items" | "total_price" | "total_cost" | "profit"
      >),
      order_items: items,
      total_price,
      total_cost,
      profit: total_price - total_cost,
    };
  });

  return (
    <AppShell>
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Orders
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Calendar shipments and shop preview orders — update fulfillment.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/calendar">Calendar</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/shop" target="_blank">
              Open shop
            </Link>
          </Button>
        </div>
      </div>

      {error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error.message} — run supabase/add-dropshipping.sql
        </p>
      ) : null}

      {orders.length === 0 && !error ? (
        <Card>
          <CardContent className="py-10 text-sm text-slate-500">
            No customer orders yet. Share your shop link to start receiving them.
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-4">
          {orders.map((order) => (
            <li key={order.id} id={`order-${order.id}`}>
              <Card>
                <CardContent className="space-y-4 py-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {order.customer_name}
                        {order.is_preview ? (
                          <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                            Preview
                          </span>
                        ) : null}
                      </p>
                      <p className="text-sm text-slate-600">
                        {order.customer_phone}
                      </p>
                      {order.location ? (
                        <p className="mt-1 text-sm text-teal-800">
                          {order.location}
                        </p>
                      ) : null}
                      {order.customer_address ? (
                        <p className="mt-1 text-sm text-slate-500">
                          {order.customer_address}
                        </p>
                      ) : null}
                      {order.note ? (
                        <p className="mt-1 text-xs text-slate-500">
                          Note: {order.note}
                        </p>
                      ) : null}
                      <p className="mt-2 text-xs text-slate-400">
                        {new Date(order.created_at).toLocaleString()} ·{" "}
                        {ORDER_STATUSES.find((s) => s.value === order.status)
                          ?.label ?? order.status}
                        {order.send_on ? ` · ship ${order.send_on}` : ""}
                        {order.source ? ` · ${order.source}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <OrderStatusSelect
                        orderId={order.id}
                        status={order.status}
                      />
                      <DeleteOrderButton id={order.id} />
                    </div>
                  </div>

                  <OrderShippingFields
                    orderId={order.id}
                    sendOn={order.send_on}
                    location={order.location}
                  />

                  <ul className="space-y-2 rounded-xl bg-slate-50 p-3 text-sm">
                    {order.order_items.map((item) => (
                      <li
                        key={item.id}
                        className="flex justify-between gap-3 text-slate-700"
                      >
                        <span>
                          {item.quantity}×{" "}
                          {item.packages?.name ??
                            item.products?.name ??
                            (item.product_id ? "Product" : "Package")}
                        </span>
                        <span className="tabular-nums">
                          {formatCurrency(
                            Number(item.unit_price) * Number(item.quantity),
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap gap-4 text-sm">
                    <p>
                      Total{" "}
                      <span className="font-semibold tabular-nums text-teal-800">
                        {formatCurrency(order.total_price)}
                      </span>
                    </p>
                    <p className="text-slate-500">
                      Cost {formatCurrency(order.total_cost)} · Profit{" "}
                      {formatCurrency(order.profit)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
