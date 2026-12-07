import { notFound } from "next/navigation";
import { updatePackage } from "@/actions/packages";
import { createClient } from "@/lib/supabase/server";
import { type PackageItem, type Product } from "@/lib/types";
import { AppShell } from "@/components/app-shell";
import { PackageForm } from "@/components/package-form";

export default async function EditPackagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: pkg }, { data: productsData }] = await Promise.all([
    supabase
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
      .eq("id", id)
      .maybeSingle(),
    supabase.from("products").select("*").order("name", { ascending: true }),
  ]);

  if (!pkg) notFound();

  const products = (productsData ?? []) as Product[];
  const items = (pkg.package_items ?? []) as PackageItem[];
  const action = updatePackage.bind(null, id);

  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight text-slate-900">
        Edit package
      </h1>
      <PackageForm
        products={products}
        initialName={pkg.name as string}
        initialDescription={(pkg.description as string | null) ?? ""}
        initialSellingPrice={(pkg.selling_price as number | null) ?? null}
        initialItems={items}
        action={action}
      />
    </AppShell>
  );
}
