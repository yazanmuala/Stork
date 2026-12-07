"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { Plus, X } from "lucide-react";
import { type ActionState } from "@/actions/packages";
import { type PackageItem, type Product } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Line = {
  key: string;
  product_id: string;
  quantity: string;
};

type PackageFormProps = {
  products: Product[];
  initialName?: string;
  initialDescription?: string | null;
  initialSellingPrice?: number | null;
  initialItems?: PackageItem[];
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
};

function toLines(items?: PackageItem[]): Line[] {
  if (!items?.length) {
    return [{ key: crypto.randomUUID(), product_id: "", quantity: "1" }];
  }
  return items.map((item) => ({
    key: item.id,
    product_id: item.product_id,
    quantity: String(item.quantity),
  }));
}

export function PackageForm({
  products,
  initialName = "",
  initialDescription = "",
  initialSellingPrice = null,
  initialItems,
  action,
}: PackageFormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription ?? "");
  const [sellingPrice, setSellingPrice] = useState(
    initialSellingPrice != null ? String(initialSellingPrice) : "",
  );
  const [lines, setLines] = useState<Line[]>(() => toLines(initialItems));
  const isEdit = Boolean(initialName);

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products],
  );

  const totals = useMemo(() => {
    let cost = 0;
    let autoPrice = 0;
    for (const line of lines) {
      const product = productMap.get(line.product_id);
      const qty = Number(line.quantity);
      if (!product || !Number.isFinite(qty) || qty <= 0) continue;
      cost += Number(product.cost) * qty;
      const unit =
        product.selling_price != null
          ? Number(product.selling_price)
          : Number(product.cost);
      autoPrice += unit * qty;
    }
    const override = sellingPrice.trim() === "" ? null : Number(sellingPrice);
    const price =
      override != null && Number.isFinite(override) ? override : autoPrice;
    return { cost, price, profit: price - cost };
  }, [lines, productMap, sellingPrice]);

  function updateLine(key: string, patch: Partial<Line>) {
    setLines((prev) =>
      prev.map((line) => (line.key === key ? { ...line, ...patch } : line)),
    );
  }

  function addLine() {
    setLines((prev) => [
      ...prev,
      { key: crypto.randomUUID(), product_id: "", quantity: "1" },
    ]);
  }

  function removeLine(key: string) {
    setLines((prev) =>
      prev.length <= 1 ? prev : prev.filter((line) => line.key !== key),
    );
  }

  if (products.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Add products first</CardTitle>
          <CardDescription>
            Packages are built from your products. Create at least one product
            before making a package.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/products/new">Add a product</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isEdit ? "Edit package" : "New package"}</CardTitle>
        <CardDescription>
          Bundle products, set a shop price, and see cost vs profit.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="name">Package name</Label>
            <Input
              id="name"
              name="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Starter gift set"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Shop description</Label>
            <Input
              id="description"
              name="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Shown on the storefront"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="selling_price">Package sell price (JOD)</Label>
            <Input
              id="selling_price"
              name="selling_price"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.001"
              value={sellingPrice}
              onChange={(e) => setSellingPrice(e.target.value)}
              placeholder="Leave empty to use product sell prices"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Products</Label>
              <Button type="button" variant="secondary" size="sm" onClick={addLine}>
                <Plus className="h-4 w-4" />
                Add line
              </Button>
            </div>

            <div className="space-y-3">
              {lines.map((line) => (
                <div
                  key={line.key}
                  className="grid grid-cols-[1fr_5.5rem_auto] gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                >
                  <div className="space-y-1">
                    <Label className="sr-only">Product</Label>
                    <select
                      name="product_id"
                      required
                      value={line.product_id}
                      onChange={(e) =>
                        updateLine(line.key, { product_id: e.target.value })
                      }
                      className="flex h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30"
                    >
                      <option value="" disabled>
                        Select product
                      </option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name} (cost {formatCurrency(Number(product.cost))})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="sr-only">Quantity</Label>
                    <Input
                      name="quantity"
                      type="number"
                      inputMode="decimal"
                      min="0.001"
                      step="any"
                      required
                      value={line.quantity}
                      onChange={(e) =>
                        updateLine(line.key, { quantity: e.target.value })
                      }
                      aria-label="Quantity"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeLine(line.key)}
                    aria-label="Remove line"
                    className="mt-0 text-slate-500"
                    disabled={lines.length <= 1}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-2 rounded-xl bg-teal-50 p-4 text-sm text-teal-950">
            <div className="flex justify-between">
              <span>Total cost</span>
              <span className="font-semibold tabular-nums">
                {formatCurrency(totals.cost)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Sell price</span>
              <span className="font-semibold tabular-nums">
                {formatCurrency(totals.price)}
              </span>
            </div>
            <div className="flex justify-between border-t border-teal-200 pt-2">
              <span>Profit</span>
              <span className="font-semibold tabular-nums">
                {formatCurrency(totals.profit)}
              </span>
            </div>
          </div>

          {state.error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {state.error}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button asChild variant="outline">
              <Link href="/packages">Cancel</Link>
            </Button>
            <Button type="submit" disabled={pending}>
              {pending
                ? "Saving…"
                : isEdit
                  ? "Save changes"
                  : "Create package"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
