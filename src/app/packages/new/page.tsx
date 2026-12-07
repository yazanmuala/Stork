import { createPackage } from "@/actions/packages";
import { createClient } from "@/lib/supabase/server";
import { type Product } from "@/lib/types";
import { AppShell } from "@/components/app-shell";
import { PackageForm } from "@/components/package-form";

export default async function NewPackagePage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("*")
    .order("name", { ascending: true });

  const products = (data ?? []) as Product[];

  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight text-slate-900">
        Create package
      </h1>
      <PackageForm products={products} action={createPackage} />
    </AppShell>
  );
}
