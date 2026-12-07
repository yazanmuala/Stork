import { createProduct } from "@/actions/products";
import { createClient } from "@/lib/supabase/server";
import { type Supplier } from "@/lib/types";
import { AppShell } from "@/components/app-shell";
import { ProductForm } from "@/components/product-form";

export default async function NewProductPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("suppliers")
    .select("*")
    .order("name", { ascending: true });

  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight text-slate-900">
        Add product
      </h1>
      <ProductForm
        suppliers={(data ?? []) as Supplier[]}
        action={createProduct}
      />
    </AppShell>
  );
}
