import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/utils";
import { type Package, type Sale } from "@/lib/types";
import { AppShell } from "@/components/app-shell";
import { SaleForm } from "@/components/sale-form";
import { DeleteSaleButton } from "@/components/delete-sale-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type CostLine = {
  quantity: number;
  products?: { cost: number } | { cost: number }[] | null;
};

function packageUnitCost(items: CostLine[]) {
  return items.reduce((sum, item) => {
    const product = Array.isArray(item.products)
      ? item.products[0]
      : item.products;
    const cost = Number(product?.cost ?? 0);
    return sum + cost * Number(item.quantity);
  }, 0);
}

export default async function SalesPage() {
  const supabase = await createClient();

  const [{ data: packagesData }, { data: salesData, error }] = await Promise.all([
    supabase.from("packages").select("*").order("name", { ascending: true }),
    supabase
      .from("sales")
      .select(
        `
        *,
        packages (
          id,
          name
        )
      `,
      )
      .order("sold_at", { ascending: false }),
  ]);

  const packages = (packagesData ?? []) as Package[];
  const sales = (salesData ?? []) as Sale[];

  const { data: packageCostsData } = await supabase.from("packages").select(
    `
      id,
      package_items (
        quantity,
        products ( cost )
      )
    `,
  );

  const costByPackage = new Map<string, number>();
  for (const pkg of packageCostsData ?? []) {
    const items = (pkg.package_items ?? []) as CostLine[];
    costByPackage.set(pkg.id as string, packageUnitCost(items));
  }

  const totalUnits = sales.reduce((sum, sale) => sum + Number(sale.quantity), 0);
  const totalCost = sales.reduce((sum, sale) => {
    const unit = costByPackage.get(sale.package_id) ?? 0;
    return sum + unit * Number(sale.quantity);
  }, 0);

  const byPackage = new Map<string, { name: string; quantity: number }>();
  for (const sale of sales) {
    const name = sale.packages?.name ?? "Unknown package";
    const current = byPackage.get(sale.package_id) ?? { name, quantity: 0 };
    current.quantity += Number(sale.quantity);
    byPackage.set(sale.package_id, current);
  }

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Manual sales log
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Optional offline quantity log only. Prefer{" "}
          <a href="/calendar" className="font-medium text-teal-800 underline">
            Calendar
          </a>{" "}
          /{" "}
          <a href="/orders" className="font-medium text-teal-800 underline">
            Orders
          </a>{" "}
          for real shipments (customer, price, profit). This page is not in the
          main nav and does not feed the dashboard.
        </p>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Packages sold
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums text-slate-900">
              {totalUnits}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Total product cost
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums text-teal-800">
              {formatCurrency(totalCost)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="mb-6">
        <SaleForm packages={packages} />
      </div>

      {byPackage.size > 0 ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base">Sold by package</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[...byPackage.values()].map((row) => (
              <div
                key={row.name}
                className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
              >
                <p className="truncate font-medium text-slate-900">{row.name}</p>
                <p className="shrink-0 tabular-nums text-slate-700">
                  {row.quantity} sold
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {error ? (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error.message}
          {error.message.toLowerCase().includes("sales")
            ? " — run supabase/add-sales.sql in the SQL Editor."
            : null}
        </p>
      ) : null}

      {sales.length === 0 && !error ? (
        <Card>
          <CardContent className="py-10 text-sm text-slate-500">
            No sales recorded yet. Add your first sale above.
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {sales.map((sale) => {
            const unit = costByPackage.get(sale.package_id) ?? 0;
            const lineCost = unit * Number(sale.quantity);
            return (
              <li key={sale.id}>
                <Card>
                  <CardContent className="flex items-start justify-between gap-3 py-4">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">
                        {sale.packages?.name ?? "Package"}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        {Number(sale.quantity)} sold ·{" "}
                        {new Date(sale.sold_at).toLocaleDateString()}
                      </p>
                      <p className="mt-1 text-sm tabular-nums text-teal-800">
                        Cost {formatCurrency(lineCost)}
                      </p>
                      {sale.note ? (
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {sale.note}
                        </p>
                      ) : null}
                    </div>
                    <DeleteSaleButton id={sale.id} />
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </AppShell>
  );
}
