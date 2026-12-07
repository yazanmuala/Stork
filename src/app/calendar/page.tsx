import { createClient } from "@/lib/supabase/server";
import { summarizeItems, type CalendarOrder } from "@/lib/calendar";
import { computeOrderTotals } from "@/lib/orders";
import {
  type OrderItem,
  type OrderSource,
  type OrderStatus,
  type Package,
  type Product,
} from "@/lib/types";
import { AppShell } from "@/components/app-shell";
import { OrdersCalendar } from "@/components/orders-calendar";

export default async function CalendarPage() {
  const supabase = await createClient();

  const [
    { data, error },
    { data: packagesData },
    { data: productsData },
  ] = await Promise.all([
    supabase
      .from("orders")
      .select(
        `
        id,
        customer_name,
        customer_phone,
        customer_address,
        note,
        send_on,
        location,
        source,
        is_preview,
        status,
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
      .order("send_on", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false }),
    supabase.from("packages").select("id, name").order("name"),
    supabase
      .from("products")
      .select("id, name, cost, selling_price")
      .order("name"),
  ]);

  const orders: CalendarOrder[] = ((data ?? []) as unknown as Array<{
    id: string;
    customer_name: string;
    customer_phone: string;
    customer_address: string | null;
    note: string | null;
    send_on: string | null;
    location: string | null;
    source: OrderSource | null;
    is_preview: boolean | null;
    status: OrderStatus;
    order_items: OrderItem[] | null;
  }>).map((order) => {
    const items = (order.order_items ?? []) as OrderItem[];
    const { total_price } = computeOrderTotals(items);
    return {
      id: order.id,
      customer_name: order.customer_name,
      customer_phone: order.customer_phone,
      customer_address: order.customer_address,
      note: order.note,
      send_on: order.send_on,
      location: order.location,
      source: order.source ?? "admin",
      is_preview: Boolean(order.is_preview),
      status: order.status,
      order_items: items,
      total_price,
      item_summary: summarizeItems(items),
    };
  });

  const packages = (packagesData ?? []) as Pick<Package, "id" | "name">[];
  const products = (productsData ?? []) as Pick<
    Product,
    "id" | "name" | "cost" | "selling_price"
  >[];

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Calendar
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Add packages or products for a day with person and location details.
        </p>
      </div>

      {error ? (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error.message}
          {/send_on|location/i.test(error.message)
            ? " — run supabase/add-order-shipping-calendar.sql"
            : /product_id/i.test(error.message)
              ? " — run supabase/add-order-product-lines.sql"
              : /source|is_preview/i.test(error.message)
                ? " — run supabase/add-order-source-preview.sql"
                : " — check Supabase schema / lock-down-rls.sql"}
        </p>
      ) : null}

      <OrdersCalendar
        orders={orders}
        packages={packages}
        products={products}
      />
    </AppShell>
  );
}
