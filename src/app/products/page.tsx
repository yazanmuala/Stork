import Link from "next/link";
import { Plus, Pencil, ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProductImageUrls } from "@/lib/product-images";
import { formatCurrency } from "@/lib/utils";
import { type Product, type ProductImage, type Supplier } from "@/lib/types";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DeleteProductButton } from "@/components/delete-product-button";
import { ProductImageGallery } from "@/components/product-image-gallery";

export default async function ProductsPage() {
  const supabase = await createClient();
  const [{ data, error }, { data: suppliersData }, imagesResult] =
    await Promise.all([
      supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("suppliers").select("id, name"),
      supabase
        .from("product_images")
        .select("*")
        .order("sort_order", { ascending: true }),
    ]);
  const imagesData = imagesResult.error ? [] : imagesResult.data;

  const suppliers = new Map(
    ((suppliersData ?? []) as Pick<Supplier, "id" | "name">[]).map((s) => [
      s.id,
      s.name,
    ]),
  );

  const imagesByProduct = new Map<string, ProductImage[]>();
  for (const img of (imagesData ?? []) as ProductImage[]) {
    const list = imagesByProduct.get(img.product_id) ?? [];
    list.push(img);
    imagesByProduct.set(img.product_id, list);
  }

  const products = ((data ?? []) as Product[]).map((product) => ({
    ...product,
    product_images: imagesByProduct.get(product.id) ?? [],
    suppliers: product.supplier_id
      ? {
          id: product.supplier_id,
          name: suppliers.get(product.supplier_id) ?? "Supplier",
        }
      : null,
  }));

  const schemaHint =
    error &&
    (error.message.toLowerCase().includes("selling_price") ||
      error.message.toLowerCase().includes("supplier") ||
      error.message.toLowerCase().includes("schema cache"))
      ? " — run supabase/add-dropshipping.sql in the SQL Editor"
      : null;

  return (
    <AppShell>
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Products
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Cost, sell price, supplier, and photos.
          </p>
        </div>
        <Button asChild>
          <Link href="/products/new">
            <Plus className="h-4 w-4" />
            Add
          </Link>
        </Button>
      </div>

      {error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error.message}
          {schemaHint}
        </p>
      ) : null}

      {products.length === 0 && !error ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3 py-10">
            <p className="text-slate-700">No products yet.</p>
            <Button asChild>
              <Link href="/products/new">
                <Plus className="h-4 w-4" />
                Add product
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {products.map((product) => {
            const sell =
              product.selling_price != null
                ? Number(product.selling_price)
                : null;
            const cost = Number(product.cost);
            const images = getProductImageUrls(product);
            return (
              <li key={product.id}>
                <Card className="overflow-hidden transition-shadow hover:shadow-md">
                  <ProductImageGallery images={images} alt={product.name} />
                  <CardContent className="space-y-2 pt-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-base font-semibold text-slate-900">
                          {product.name}
                        </p>
                        {product.suppliers?.name ? (
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            {product.suppliers.name}
                          </p>
                        ) : null}
                        {images.length > 1 ? (
                          <p className="mt-1 text-xs text-slate-400">
                            {images.length} photos
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5">
                        {product.supplier_url ? (
                          <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            aria-label="Supplier link"
                          >
                            <a
                              href={product.supplier_url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </Button>
                        ) : null}
                        <Button
                          asChild
                          variant="ghost"
                          size="icon"
                          aria-label="Edit"
                        >
                          <Link href={`/products/${product.id}/edit`}>
                            <Pencil className="h-4 w-4" />
                          </Link>
                        </Button>
                        <DeleteProductButton
                          id={product.id}
                          name={product.name}
                        />
                      </div>
                    </div>
                    <p className="text-sm tabular-nums text-teal-800">
                      Sell {sell != null ? formatCurrency(sell) : "not set"}
                    </p>
                    <p className="text-xs tabular-nums text-slate-500">
                      Cost {formatCurrency(cost)}
                      {sell != null
                        ? ` · Profit ${formatCurrency(sell - cost)}`
                        : null}
                    </p>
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
