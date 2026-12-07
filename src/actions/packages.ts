"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import { packageSchema } from "@/lib/validations";

export type { ActionState };

function parsePackageForm(formData: FormData) {
  const name = formData.get("name");
  const description = formData.get("description")?.toString() ?? "";
  const selling_price = formData.get("selling_price")?.toString() ?? "";
  const productIds = formData.getAll("product_id") as string[];
  const quantities = formData.getAll("quantity") as string[];

  const items = productIds
    .map((product_id, index) => ({
      product_id,
      quantity: quantities[index],
    }))
    .filter((item) => item.product_id);

  return packageSchema.safeParse({ name, description, selling_price, items });
}

export async function createPackage(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireAdmin();
  if (!auth.ok) return { error: auth.error };

  const parsed = parsePackageForm(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = auth.supabase;

  const { data: pkg, error } = await supabase
    .from("packages")
    .insert({
      name: parsed.data.name,
      description: parsed.data.description,
      selling_price: parsed.data.selling_price,
    })
    .select("id")
    .single();

  if (error || !pkg) {
    return { error: error?.message ?? "Could not create package" };
  }

  const { error: itemsError } = await supabase.from("package_items").insert(
    parsed.data.items.map((item) => ({
      package_id: pkg.id,
      product_id: item.product_id,
      quantity: item.quantity,
    })),
  );

  if (itemsError) {
    await supabase.from("packages").delete().eq("id", pkg.id);
    return { error: itemsError.message };
  }

  revalidatePath("/packages");
  revalidatePath("/shop");
  redirect("/packages");
}

export async function updatePackage(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireAdmin();
  if (!auth.ok) return { error: auth.error };

  const parsed = parsePackageForm(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = auth.supabase;

  const { error } = await supabase
    .from("packages")
    .update({
      name: parsed.data.name,
      description: parsed.data.description,
      selling_price: parsed.data.selling_price,
    })
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }

  const { error: deleteError } = await supabase
    .from("package_items")
    .delete()
    .eq("package_id", id);

  if (deleteError) {
    return { error: deleteError.message };
  }

  const { error: itemsError } = await supabase.from("package_items").insert(
    parsed.data.items.map((item) => ({
      package_id: id,
      product_id: item.product_id,
      quantity: item.quantity,
    })),
  );

  if (itemsError) {
    return { error: itemsError.message };
  }

  revalidatePath("/packages");
  revalidatePath("/shop");
  redirect("/packages");
}

export async function deletePackage(id: string): Promise<ActionState> {
  const auth = await requireAdmin();
  if (!auth.ok) return { error: auth.error };
  const { error } = await auth.supabase.from("packages").delete().eq("id", id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/packages");
  revalidatePath("/shop");
  return {};
}
