import { notFound } from "next/navigation";
import { updateProduct } from "@/actions/products";
import { createClient } from "@/lib/supabase/server";
import { type Product, type ProductImage, type Supplier } from "@/lib/types";
import { AppShell } from "@/components/app-shell";
import { ProductForm } from "@/components/product-form";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data }, { data: suppliersData }, imagesResult] = await Promise.all([
    supabase.from("products").select("*").eq("id", id).maybeSingle(),
    supabase.from("suppliers").select("*").order("name", { ascending: true }),
    supabase
      .from("product_images")
      .select("*")
      .eq("product_id", id)
      .order("sort_order", { ascending: true }),
  ]);

  if (!data) notFound();

  const product = {
    ...(data as Product),
    product_images: (imagesResult.error
      ? []
      : (imagesResult.data ?? [])) as ProductImage[],
  };
  const action = updateProduct.bind(null, product.id);

  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight text-slate-900">
        Edit product
      </h1>
      <ProductForm
        product={product}
        suppliers={(suppliersData ?? []) as Supplier[]}
        action={action}
      />
    </AppShell>
  );
}
