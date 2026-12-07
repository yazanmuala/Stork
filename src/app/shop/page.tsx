import Image from "next/image";
import { Package as PackageIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  computePackageCost,
  computePackagePrice,
} from "@/lib/pricing";
import { formatCurrency } from "@/lib/utils";
import { type PackageItem } from "@/lib/types";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { Card, CardContent } from "@/components/ui/card";

export default async function ShopPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("packages")
    .select(
      `
      id,
      name,
      description,
      selling_price,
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

  const packages = (data ?? []).map((pkg) => {
    const items = (pkg.package_items ?? []) as unknown as PackageItem[];
    const price = computePackagePrice(
      items,
      pkg.selling_price as number | null,
    );
    const cost = computePackageCost(items);
    const imageUrl =
      items.find((item) => item.products?.image_url)?.products?.image_url ??
      null;
    return {
      id: pkg.id as string,
      name: pkg.name as string,
      description: (pkg.description as string | null) ?? null,
      price,
      cost,
      imageUrl,
      itemCount: items.length,
    };
  });

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
          Shop packages
        </h1>
        <p className="mt-2 text-slate-600">
          Browse ready-made packages and place an order in Jordanian Dinar.
        </p>
      </div>

      {error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error.message}
        </p>
      ) : null}

      {packages.length === 0 && !error ? (
        <Card>
          <CardContent className="py-10 text-sm text-slate-500">
            No packages are available yet.
          </CardContent>
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {packages.map((pkg) => (
            <li key={pkg.id}>
              <Card className="overflow-hidden">
                <div className="relative aspect-[4/3] bg-slate-100">
                  {pkg.imageUrl ? (
                    <Image
                      src={pkg.imageUrl}
                      alt={pkg.name}
                      fill
                      className="object-cover"
                      sizes="(max-width: 640px) 100vw, 50vw"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-300">
                      <PackageIcon className="h-10 w-10" />
                    </div>
                  )}
                </div>
                <CardContent className="space-y-3 pt-4">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      {pkg.name}
                    </h2>
                    {pkg.description ? (
                      <p className="mt-1 text-sm text-slate-600">
                        {pkg.description}
                      </p>
                    ) : (
                      <p className="mt-1 text-sm text-slate-500">
                        {pkg.itemCount}{" "}
                        {pkg.itemCount === 1 ? "item" : "items"} included
                      </p>
                    )}
                  </div>
                  <p className="text-xl font-semibold tabular-nums text-teal-800">
                    {formatCurrency(pkg.price)}
                  </p>
                  <AddToCartButton
                    packageId={pkg.id}
                    name={pkg.name}
                    unitPrice={pkg.price}
                    imageUrl={pkg.imageUrl}
                  />
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
