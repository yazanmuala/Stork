import Link from "next/link";
import Image from "next/image";
import { Plus, Pencil, Package as PackageIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  computePackageCost,
  computePackagePrice,
  computeProfit,
} from "@/lib/pricing";
import { formatCurrency } from "@/lib/utils";
import { type PackageItem, type PackageWithItems } from "@/lib/types";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DeletePackageButton } from "@/components/delete-package-button";

export default async function PackagesPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("packages")
    .select(
      `
      *,
      package_items (
        id,
        package_id,
        product_id,
        quantity,
        products (
          id,
          name,
          cost,
          selling_price,
          image_url
        )
      )
    `,
    )
    .order("created_at", { ascending: false });

  const packages: PackageWithItems[] = (data ?? []).map((pkg) => {
    const items = (pkg.package_items ?? []) as PackageItem[];
    const total_cost = computePackageCost(items);
    const total_price = computePackagePrice(
      items,
      pkg.selling_price as number | null,
    );
    return {
      ...(pkg as Omit<
        PackageWithItems,
        "total_cost" | "package_items" | "total_price" | "profit"
      >),
      package_items: items,
      total_cost,
      total_price,
      profit: computeProfit(total_price, total_cost),
    };
  });

  return (
    <AppShell>
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Packages
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Bundles with cost, sell price, and profit.
          </p>
        </div>
        <Button asChild>
          <Link href="/packages/new">
            <Plus className="h-4 w-4" />
            Add
          </Link>
        </Button>
      </div>

      {error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error.message}
        </p>
      ) : null}

      {packages.length === 0 && !error ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3 py-10">
            <p className="text-slate-700">No packages yet.</p>
            <Button asChild>
              <Link href="/packages/new">
                <Plus className="h-4 w-4" />
                Create package
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {packages.map((pkg) => {
            const thumbs = pkg.package_items
              .map((item) => item.products)
              .filter(Boolean)
              .slice(0, 4);

            return (
              <li key={pkg.id}>
                <Card className="overflow-hidden transition-shadow hover:shadow-md">
                  <div className="relative flex h-36 items-center justify-center gap-2 overflow-hidden bg-slate-100 px-3">
                    {thumbs.length > 0 ? (
                      <div className="flex -space-x-3">
                        {thumbs.map((product, index) => (
                          <div
                            key={product!.id}
                            className="relative h-20 w-20 overflow-hidden rounded-2xl border-2 border-white bg-white shadow-sm"
                            style={{ zIndex: thumbs.length - index }}
                          >
                            {product!.image_url ? (
                              <Image
                                src={product!.image_url}
                                alt={product!.name}
                                fill
                                className="object-cover"
                                sizes="80px"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-slate-50 text-slate-300">
                                <PackageIcon className="h-6 w-6" />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <PackageIcon className="h-10 w-10 text-slate-300" />
                    )}
                  </div>
                  <CardContent className="flex items-start justify-between gap-2 pt-4">
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold text-slate-900">
                        {pkg.name}
                      </p>
                      <p className="mt-1 text-sm tabular-nums text-teal-800">
                        Sell {formatCurrency(pkg.total_price)}
                      </p>
                      <p className="mt-0.5 text-xs tabular-nums text-slate-500">
                        Cost {formatCurrency(pkg.total_cost)} · Profit{" "}
                        {formatCurrency(pkg.profit)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <Button
                        asChild
                        variant="ghost"
                        size="icon"
                        aria-label="Edit"
                      >
                        <Link href={`/packages/${pkg.id}/edit`}>
                          <Pencil className="h-4 w-4" />
                        </Link>
                      </Button>
                      <DeletePackageButton id={pkg.id} name={pkg.name} />
                    </div>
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
