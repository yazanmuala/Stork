"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ImagePlus, X } from "lucide-react";
import { type ActionState } from "@/actions/products";
import { MAX_IMAGE_BYTES, MAX_PRODUCT_IMAGES } from "@/lib/product-images";
import { type Product, type Supplier } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";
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

type ExistingImage = {
  id: string;
  url: string;
};

type NewImage = {
  key: string;
  file: File;
  preview: string;
};

type ProductFormProps = {
  product?: Product;
  suppliers?: Supplier[];
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
};

function initialExisting(product?: Product): ExistingImage[] {
  if (!product) return [];
  if (product.product_images?.length) {
    return [...product.product_images]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((img) => ({ id: img.id, url: img.url }));
  }
  return product.image_url
    ? [{ id: "legacy-cover", url: product.image_url }]
    : [];
}

export function ProductForm({
  product,
  suppliers = [],
  action,
}: ProductFormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  const [existing, setExisting] = useState<ExistingImage[]>(() =>
    initialExisting(product),
  );
  const [newImages, setNewImages] = useState<NewImage[]>([]);
  const [clientError, setClientError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isEdit = Boolean(product);

  const allPreviews = useMemo(
    () => [...existing.map((img) => img.url), ...newImages.map((img) => img.preview)],
    [existing, newImages],
  );
  const safeIndex =
    allPreviews.length === 0
      ? 0
      : Math.min(activeIndex, allPreviews.length - 1);

  useEffect(() => {
    return () => {
      newImages.forEach((img) => URL.revokeObjectURL(img.preview));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onImagesSelected(fileList: FileList | null) {
    if (!fileList?.length) return;
    const incoming = Array.from(fileList);
    const remaining = MAX_PRODUCT_IMAGES - (existing.length + newImages.length);

    if (remaining <= 0) {
      setClientError(`You can add up to ${MAX_PRODUCT_IMAGES} images.`);
      return;
    }

    const accepted: NewImage[] = [];
    for (const file of incoming.slice(0, remaining)) {
      if (file.size > MAX_IMAGE_BYTES) {
        setClientError("Each image must be 5 MB or smaller.");
        continue;
      }
      accepted.push({
        key: crypto.randomUUID(),
        file,
        preview: URL.createObjectURL(file),
      });
    }

    if (accepted.length) {
      setClientError(null);
      setNewImages((prev) => [...prev, ...accepted]);
      setActiveIndex(existing.length + newImages.length);
    }

    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function removeExisting(id: string) {
    setExisting((prev) => prev.filter((img) => img.id !== id));
    setClientError(null);
  }

  function removeNew(key: string) {
    setNewImages((prev) => {
      const target = prev.find((img) => img.key === key);
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((img) => img.key !== key);
    });
    setClientError(null);
  }

  const activePreview = allPreviews[safeIndex] ?? null;
  const values = state.values;
  const sellRaw =
    values?.selling_price ??
    (product?.selling_price != null ? String(product.selling_price) : "");
  const costValue = Number(values?.cost ?? product?.cost ?? NaN);
  const sellValue = Number(sellRaw);
  const missingSell = sellRaw.trim() === "";
  const belowCost =
    !missingSell &&
    Number.isFinite(costValue) &&
    Number.isFinite(sellValue) &&
    sellValue < costValue;

  return (
    <form action={formAction} className="space-y-4">
      {existing.map((img) =>
        img.id === "legacy-cover" ? (
          <input
            key={img.id}
            type="hidden"
            name="keep_legacy_url"
            value={img.url}
          />
        ) : (
          <input key={img.id} type="hidden" name="keep_image_id" value={img.id} />
        ),
      )}

      <Card className="overflow-hidden">
        <div className="relative aspect-[4/3] bg-slate-100">
          {activePreview ? (
            <Image
              src={activePreview}
              alt="Product preview"
              fill
              unoptimized={activePreview.startsWith("blob:")}
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 640px"
            />
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex h-full w-full flex-col items-center justify-center gap-3 text-slate-500 transition-colors hover:bg-slate-50 hover:text-teal-700"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white">
                <ImagePlus className="h-6 w-6" />
              </span>
              <span className="text-sm font-medium">Add product photos</span>
              <span className="text-xs text-slate-400">
                Up to {MAX_PRODUCT_IMAGES} · max 5 MB each
              </span>
            </button>
          )}
        </div>

        <div className="space-y-3 border-t border-slate-200 p-4">
          <div className="flex flex-wrap gap-2">
            {existing.map((img, index) => (
              <div key={img.id} className="relative h-16 w-16">
                <button
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  className="relative h-16 w-16 overflow-hidden rounded-xl border border-slate-200"
                >
                  <Image
                    src={img.url}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="64px"
                  />
                </button>
                <button
                  type="button"
                  aria-label="Remove image"
                  onClick={() => removeExisting(img.id)}
                  className="absolute -right-1 -top-1 rounded-full bg-white p-0.5 shadow"
                >
                  <X className="h-3.5 w-3.5 text-slate-700" />
                </button>
              </div>
            ))}
            {newImages.map((img, index) => (
              <div key={img.key} className="relative h-16 w-16">
                <button
                  type="button"
                  onClick={() => setActiveIndex(existing.length + index)}
                  className="relative h-16 w-16 overflow-hidden rounded-xl border border-teal-300"
                >
                  <Image
                    src={img.preview}
                    alt=""
                    fill
                    unoptimized
                    className="object-cover"
                    sizes="64px"
                  />
                </button>
                <button
                  type="button"
                  aria-label="Remove new image"
                  onClick={() => removeNew(img.key)}
                  className="absolute -right-1 -top-1 rounded-full bg-white p-0.5 shadow"
                >
                  <X className="h-3.5 w-3.5 text-slate-700" />
                </button>
              </div>
            ))}
            {existing.length + newImages.length < MAX_PRODUCT_IMAGES ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-16 w-16 items-center justify-center rounded-xl border border-dashed border-slate-300 text-slate-500 hover:border-teal-600 hover:text-teal-700"
              >
                <ImagePlus className="h-5 w-5" />
              </button>
            ) : null}
          </div>
          <p className="text-xs text-slate-500">
            {existing.length + newImages.length}/{MAX_PRODUCT_IMAGES} photos
          </p>
          <input
            ref={fileInputRef}
            name="images"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            className="sr-only"
            onChange={(e) => onImagesSelected(e.target.files)}
          />
          {/* Ensure selected files are included even after controlled UI changes */}
          {newImages.map((img) => (
            <input
              key={img.key}
              type="file"
              name="images"
              className="hidden"
              // Can't re-assign FileList easily; DataTransfer workaround below via form submit
            />
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{isEdit ? "Edit product" : "New product"}</CardTitle>
          <CardDescription>
            Cost, selling price, and supplier details for dropshipping.
          </CardDescription>
        </CardHeader>
        <CardContent
          key={values ? `err-${JSON.stringify(values)}` : "ok"}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="name">Name *</Label>
            <Input
              id="name"
              name="name"
              required
              defaultValue={values?.name ?? product?.name ?? ""}
              placeholder="e.g. Ceramic mug"
              aria-invalid={Boolean(state.fieldErrors?.name)}
              className={cn(
                state.fieldErrors?.name &&
                  "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/30",
              )}
            />
            {state.fieldErrors?.name ? (
              <p className="text-sm text-red-600">{state.fieldErrors.name}</p>
            ) : null}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="cost">Your cost (JOD) *</Label>
              <Input
                id="cost"
                name="cost"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.001"
                required
                defaultValue={values?.cost ?? product?.cost ?? ""}
                placeholder="0.000"
                aria-invalid={Boolean(state.fieldErrors?.cost)}
                className={cn(
                  state.fieldErrors?.cost &&
                    "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/30",
                )}
              />
              {state.fieldErrors?.cost ? (
                <p className="text-sm text-red-600">{state.fieldErrors.cost}</p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="selling_price">Selling price (JOD)</Label>
              <Input
                id="selling_price"
                name="selling_price"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.001"
                defaultValue={
                  values?.selling_price ?? product?.selling_price ?? ""
                }
                placeholder="Optional"
              />
            </div>
          </div>
          {missingSell || belowCost ? (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
              {missingSell
                ? "No selling price — the app will fall back to cost (0 profit)."
                : "Selling price is below cost."}
            </p>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="supplier_id">Supplier</Label>
            <select
              id="supplier_id"
              name="supplier_id"
              defaultValue={values?.supplier_id ?? product?.supplier_id ?? ""}
              className="flex h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30"
            >
              <option value="">No supplier</option>
              {suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="supplier_url">Supplier product link</Label>
            <Input
              id="supplier_url"
              name="supplier_url"
              type="url"
              defaultValue={values?.supplier_url ?? product?.supplier_url ?? ""}
              placeholder="https://..."
              aria-invalid={Boolean(state.fieldErrors?.supplier_url)}
              className={cn(
                state.fieldErrors?.supplier_url &&
                  "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/30",
              )}
            />
            {state.fieldErrors?.supplier_url ? (
              <p className="text-sm text-red-600">
                {state.fieldErrors.supplier_url}
              </p>
            ) : null}
          </div>
          {product?.cost != null && product?.selling_price != null && !values ? (
            <p className="rounded-lg bg-teal-50 px-3 py-2 text-sm text-teal-900">
              Profit per unit:{" "}
              {formatCurrency(
                Number(product.selling_price) - Number(product.cost),
              )}
            </p>
          ) : null}
          {clientError || state.error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {clientError ?? state.error}
            </p>
          ) : null}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button asChild variant="outline">
              <Link href="/products">Cancel</Link>
            </Button>
            <Button
              type="submit"
              disabled={pending || Boolean(clientError)}
              onClick={() => {
                // Attach File objects to the real file input via DataTransfer
                if (!fileInputRef.current) return;
                const dt = new DataTransfer();
                newImages.forEach((img) => dt.items.add(img.file));
                fileInputRef.current.files = dt.files;
              }}
            >
              {pending
                ? "Saving…"
                : isEdit
                  ? "Save changes"
                  : "Add product"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
