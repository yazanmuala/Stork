"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import {
  deleteProductImages,
  MAX_PRODUCT_IMAGES,
  uploadProductImage,
} from "@/lib/product-images";
import { productSchema } from "@/lib/validations";

export type { ActionState };

function getImageFiles(formData: FormData) {
  return formData
    .getAll("images")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
}

function parseProductForm(formData: FormData) {
  return productSchema.safeParse({
    name: formData.get("name"),
    cost: formData.get("cost"),
    selling_price: formData.get("selling_price")?.toString() ?? "",
    supplier_id: formData.get("supplier_id")?.toString() ?? "",
    supplier_url: formData.get("supplier_url")?.toString() ?? "",
  });
}

function revalidateProductPaths() {
  revalidatePath("/products");
  revalidatePath("/packages");
  revalidatePath("/shop");
  revalidatePath("/dashboard");
  revalidatePath("/calendar");
  revalidatePath("/orders");
}

function formValues(formData: FormData) {
  return {
    name: String(formData.get("name") ?? ""),
    cost: String(formData.get("cost") ?? ""),
    selling_price: String(formData.get("selling_price") ?? ""),
    supplier_id: String(formData.get("supplier_id") ?? ""),
    supplier_url: String(formData.get("supplier_url") ?? ""),
  };
}

export async function createProduct(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireAdmin();
  if (!auth.ok) return { error: auth.error, values: formValues(formData) };

  const parsed = parseProductForm(formData);
  const values = formValues(formData);

  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      error: issue?.message ?? "Invalid input",
      fieldErrors: issue?.path[0]
        ? { [String(issue.path[0])]: issue.message }
        : undefined,
      values,
    };
  }

  const files = getImageFiles(formData);
  if (files.length > MAX_PRODUCT_IMAGES) {
    return {
      error: `You can upload up to ${MAX_PRODUCT_IMAGES} images.`,
      values,
    };
  }

  const supabase = auth.supabase;
  const uploadedUrls: string[] = [];

  for (const file of files) {
    const uploaded = await uploadProductImage(supabase, file);
    if (uploaded.error) {
      await deleteProductImages(supabase, uploadedUrls);
      return { error: uploaded.error };
    }
    if (uploaded.url) uploadedUrls.push(uploaded.url);
  }

  const cover = uploadedUrls[0] ?? null;

  const { data: product, error } = await supabase
    .from("products")
    .insert({
      name: parsed.data.name,
      cost: parsed.data.cost,
      selling_price: parsed.data.selling_price,
      supplier_id: parsed.data.supplier_id,
      supplier_url: parsed.data.supplier_url,
      image_url: cover,
    })
    .select("id")
    .single();

  if (error || !product) {
    await deleteProductImages(supabase, uploadedUrls);
    return {
      error: error?.message ?? "Could not create product",
      values,
    };
  }

  if (uploadedUrls.length > 0) {
    const { error: imagesError } = await supabase.from("product_images").insert(
      uploadedUrls.map((url, index) => ({
        product_id: product.id,
        url,
        sort_order: index,
      })),
    );

    if (imagesError) {
      await supabase.from("products").delete().eq("id", product.id);
      await deleteProductImages(supabase, uploadedUrls);
      return { error: imagesError.message };
    }
  }

  revalidateProductPaths();
  redirect("/products");
}

export async function updateProduct(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireAdmin();
  if (!auth.ok) return { error: auth.error, values: formValues(formData) };

  const parsed = parseProductForm(formData);
  const values = formValues(formData);

  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      error: issue?.message ?? "Invalid input",
      fieldErrors: issue?.path[0]
        ? { [String(issue.path[0])]: issue.message }
        : undefined,
      values,
    };
  }

  const supabase = auth.supabase;
  const keepIds = formData
    .getAll("keep_image_id")
    .map(String)
    .filter(Boolean);
  const keepLegacyUrl = formData.get("keep_legacy_url")?.toString() || null;
  const files = getImageFiles(formData);

  const { data: existingImages, error: existingError } = await supabase
    .from("product_images")
    .select("id, url, sort_order")
    .eq("product_id", id)
    .order("sort_order", { ascending: true });

  if (existingError) {
    // Table may not exist yet — fall back to legacy single image_url
    if (existingError.message.toLowerCase().includes("product_images")) {
      return {
        error:
          "Multi-image table missing — run supabase/add-product-multi-images.sql",
      };
    }
    return { error: existingError.message };
  }

  const kept = (existingImages ?? []).filter((img) => keepIds.includes(img.id));
  const removed = (existingImages ?? []).filter(
    (img) => !keepIds.includes(img.id),
  );

  if (kept.length + files.length > MAX_PRODUCT_IMAGES) {
    return { error: `You can keep up to ${MAX_PRODUCT_IMAGES} images.` };
  }

  const uploadedUrls: string[] = [];
  for (const file of files) {
    const uploaded = await uploadProductImage(supabase, file);
    if (uploaded.error) {
      await deleteProductImages(supabase, uploadedUrls);
      return { error: uploaded.error };
    }
    if (uploaded.url) uploadedUrls.push(uploaded.url);
  }

  if (removed.length > 0) {
    await supabase
      .from("product_images")
      .delete()
      .in(
        "id",
        removed.map((img) => img.id),
      );
    await deleteProductImages(
      supabase,
      removed.map((img) => img.url),
    );
  }

  if (uploadedUrls.length > 0) {
    const startOrder = kept.length;
    const { error: imagesError } = await supabase.from("product_images").insert(
      uploadedUrls.map((url, index) => ({
        product_id: id,
        url,
        sort_order: startOrder + index,
      })),
    );
    if (imagesError) {
      await deleteProductImages(supabase, uploadedUrls);
      return { error: imagesError.message };
    }
  }

  // Re-number kept images
  for (let i = 0; i < kept.length; i++) {
    await supabase
      .from("product_images")
      .update({ sort_order: i })
      .eq("id", kept[i].id);
  }

  let cover = kept[0]?.url ?? uploadedUrls[0] ?? null;

  if (!cover && keepLegacyUrl && kept.length === 0 && uploadedUrls.length === 0) {
    cover = keepLegacyUrl;
    await supabase.from("product_images").insert({
      product_id: id,
      url: keepLegacyUrl,
      sort_order: 0,
    });
  }

  const { error } = await supabase
    .from("products")
    .update({
      name: parsed.data.name,
      cost: parsed.data.cost,
      selling_price: parsed.data.selling_price,
      supplier_id: parsed.data.supplier_id,
      supplier_url: parsed.data.supplier_url,
      image_url: cover,
    })
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }

  revalidateProductPaths();
  redirect("/products");
}

export async function deleteProduct(id: string): Promise<ActionState> {
  const auth = await requireAdmin();
  if (!auth.ok) return { error: auth.error };
  const supabase = auth.supabase;

  const { data: usages, error: usageError } = await supabase
    .from("package_items")
    .select("package_id, packages(name)")
    .eq("product_id", id);

  if (usageError) {
    return { error: usageError.message };
  }

  if (usages && usages.length > 0) {
    const names = usages
      .map((row) => {
        const pkg = row.packages as
          | { name?: string }
          | { name?: string }[]
          | null;
        if (Array.isArray(pkg)) return pkg[0]?.name;
        return pkg?.name;
      })
      .filter(Boolean);
    const unique = [...new Set(names)];
    return {
      error: `This product is used in: ${unique.join(", ")}. Remove it from those packages first.`,
    };
  }

  const { data: images } = await supabase
    .from("product_images")
    .select("url")
    .eq("product_id", id);

  const { data: product } = await supabase
    .from("products")
    .select("image_url")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.from("products").delete().eq("id", id);

  if (error) {
    return { error: error.message };
  }

  const urls = [
    ...(images ?? []).map((img) => img.url as string),
    product?.image_url as string | null,
  ];
  await deleteProductImages(supabase, urls);

  revalidateProductPaths();
  return {};
}
