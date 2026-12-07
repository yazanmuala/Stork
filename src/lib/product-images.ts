import { type SupabaseClient } from "@supabase/supabase-js";

import { type ProductImage } from "@/lib/types";

export const PRODUCT_IMAGES_BUCKET = "product-images";
export const MAX_IMAGE_BYTES = 5_242_880; // 5 MB
export const MAX_PRODUCT_IMAGES = 8;
export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export function getProductImageUrls(product: {
  image_url?: string | null;
  product_images?: ProductImage[] | null;
}) {
  const fromGallery = [...(product.product_images ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((img) => img.url)
    .filter(Boolean);
  if (fromGallery.length > 0) return fromGallery;
  return product.image_url ? [product.image_url] : [];
}

export function getProductCoverUrl(product: {
  image_url?: string | null;
  product_images?: ProductImage[] | null;
}) {
  return getProductImageUrls(product)[0] ?? null;
}

export function storagePathFromPublicUrl(url: string | null | undefined) {
  if (!url) return null;
  const marker = `/object/public/${PRODUCT_IMAGES_BUCKET}/`;
  const index = url.indexOf(marker);
  if (index === -1) return null;
  return decodeURIComponent(url.slice(index + marker.length));
}

export async function uploadProductImage(
  supabase: SupabaseClient,
  file: File,
) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return { error: "Image must be JPEG, PNG, WebP, or GIF." };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { error: "Image must be 5 MB or smaller." };
  }

  const ext =
    file.type === "image/jpeg"
      ? "jpg"
      : file.type === "image/png"
        ? "png"
        : file.type === "image/webp"
          ? "webp"
          : "gif";

  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(path, file, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    return { error: error.message };
  }

  const { data } = supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .getPublicUrl(path);

  return { url: data.publicUrl, path };
}

export async function deleteProductImage(
  supabase: SupabaseClient,
  imageUrl: string | null | undefined,
) {
  const path = storagePathFromPublicUrl(imageUrl);
  if (!path) return;

  await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([path]);
}

export async function deleteProductImages(
  supabase: SupabaseClient,
  imageUrls: Array<string | null | undefined>,
) {
  const paths = imageUrls
    .map((url) => storagePathFromPublicUrl(url))
    .filter((path): path is string => Boolean(path));
  if (paths.length === 0) return;
  await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(paths);
}
