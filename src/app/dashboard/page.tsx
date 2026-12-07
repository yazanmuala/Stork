import Link from "next/link";
import {
  CalendarDays,
  ClipboardList,
  Store,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/utils";
import { computeOrderTotals, todayKeyAmman } from "@/lib/orders";
import { type OrderItem } from "@/lib/types";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type OrderRow = {
  id: string;
  status: string;
  created_at: string;
  send_on: string | null;
  is_preview: boolean | null;
  order_items: OrderItem[] | null;
};

function addDaysKey(key: string, days: number) {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(y, m - 1, d + days);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const todayKey = todayKeyAmman();
  const weekEndKey = addDaysKey(todayKey, 7);

  const { data, error } = await supabase
    .from("orders")
    .select(
      `
      id,
      status,
      created_at,
      send_on,
      is_preview,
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

  const orders = (data ?? []) as unknown as OrderRow[];
  const realOrders = orders.filter((o) => !o.is_preview);
  const activeOrders = realOrders.filter((o) => o.status !== "cancelled");

  const pendingCount = activeOrders.filter((o) => o.status === "pending").length;
  const orderedCount = activeOrders.filter((o) => o.status === "ordered").length;
  const ordersToday = activeOrders.filter(
    (o) => todayKeyAmman(new Date(o.created_at)) === todayKey,
  ).length;

  const shippingToday = activeOrders.filter(
    (o) => o.send_on === todayKey,
  ).length;
  const shippingNext7 = activeOrders.filter(
    (o) =>
      o.send_on != null &&
      o.send_on > todayKey &&
      o.send_on <= weekEndKey,
  ).length;
  const overdue = activeOrders.filter(
    (o) =>
      o.send_on != null &&
      o.send_on < todayKey &&
      o.status !== "delivered" &&
      o.status !== "shipped",
  ).length;
  const unscheduled = activeOrders.filter((o) => !o.send_on).length;

  let revenue = 0;
  let cost = 0;
  const packageStats = new Map<
    string,
    { id: string; name: string; quantity: number; revenue: number }
  >();
  const productStats = new Map<
    string,
    { id: string; name: string; quantity: number; revenue: number }
  >();

  for (const order of activeOrders) {
    const items = (order.order_items ?? []) as OrderItem[];
    const totals = computeOrderTotals(items);
    revenue += totals.total_price;
    cost += totals.total_cost;

    for (const item of items) {
      if (item.package_id) {
        const name = item.packages?.name ?? "Package";
        const current = packageStats.get(item.package_id) ?? {
          id: item.package_id,
          name,
          quantity: 0,
          revenue: 0,
        };
        current.quantity += Number(item.quantity);
        current.revenue += Number(item.unit_price) * Number(item.quantity);
        packageStats.set(item.package_id, current);
      } else if (item.product_id) {
        const name = item.products?.name ?? "Product";
        const current = productStats.get(item.product_id) ?? {
          id: item.product_id,
          name,
          quantity: 0,
          revenue: 0,
        };
        current.quantity += Number(item.quantity);
        current.revenue += Number(item.unit_price) * Number(item.quantity);
        productStats.set(item.product_id, current);
      }
    }
  }

  const profit = revenue - cost;
  const topPackages = [...packageStats.values()]
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
    .slice(0, 5);
  const topProducts = [...productStats.values()]
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
    .slice(0, 5);

  const attention = pendingCount + orderedCount + overdue + unscheduled;

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Shipping workload and profit from real (non-preview) orders.
        </p>
      </div>

      {error ? (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error.message}
          {/is_preview|source/i.test(error.message)
            ? " — run supabase/add-order-source-preview.sql"
            : " — check Supabase setup / lock-down-rls.sql"}
        </p>
      ) : null}

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Ship today
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums text-teal-800">
              {shippingToday}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Next 7 days
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums text-sky-700">
              {shippingNext7}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Overdue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums text-red-700">
              {overdue}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Unscheduled
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums text-amber-700">
              {unscheduled}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Pending
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums text-amber-700">
              {pendingCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Ordered
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums text-sky-700">
              {orderedCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Created today
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums text-slate-900">
              {ordersToday}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Profit
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums text-teal-800">
              {formatCurrency(profit)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums text-slate-900">
              {formatCurrency(revenue)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Cost
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums text-slate-700">
              {formatCurrency(cost)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Margin
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums text-teal-800">
              {revenue > 0 ? `${Math.round((profit / revenue) * 100)}%` : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top packages</CardTitle>
          </CardHeader>
          <CardContent>
            {topPackages.length === 0 ? (
              <p className="text-sm text-slate-500">
                No package volume yet. Add calendar shipments or schedule orders.
              </p>
            ) : (
              <ul className="space-y-3">
                {topPackages.map((pkg) => (
                  <li
                    key={pkg.id}
                    className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">
                        {pkg.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {pkg.quantity} sold
                      </p>
                    </div>
                    <p className="shrink-0 tabular-nums text-sm text-teal-800">
                      {formatCurrency(pkg.revenue)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top products</CardTitle>
          </CardHeader>
          <CardContent>
            {topProducts.length === 0 ? (
              <p className="text-sm text-slate-500">
                No individual product lines yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {topProducts.map((pkg) => (
                  <li
                    key={pkg.id}
                    className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">
                        {pkg.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {pkg.quantity} sold
                      </p>
                    </div>
                    <p className="shrink-0 tabular-nums text-sm text-teal-800">
                      {formatCurrency(pkg.revenue)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <Button asChild>
          <Link href="/calendar">
            <CalendarDays className="h-4 w-4" />
            Calendar
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/orders">
            <ClipboardList className="h-4 w-4" />
            Orders
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/shop">
            <Store className="h-4 w-4" />
            Shop preview
          </Link>
        </Button>
      </div>

      {attention > 0 ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
            <p className="text-sm text-slate-700">
              {attention} item{attention === 1 ? "" : "s"} need attention
              (pending, ordered, overdue, or unscheduled).
            </p>
            <Button asChild>
              <Link href="/calendar">Open calendar</Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </AppShell>
  );
}
