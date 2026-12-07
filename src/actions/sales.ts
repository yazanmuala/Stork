"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import { saleSchema } from "@/lib/validations";

export type { ActionState };

/** Manual sales log — prefer Orders/Calendar for real shipments. */
export async function createSale(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireAdmin();
  if (!auth.ok) return { error: auth.error };

  const parsed = saleSchema.safeParse({
    package_id: formData.get("package_id"),
    quantity: formData.get("quantity"),
    sold_at: formData.get("sold_at"),
    note: formData.get("note") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const soldAt = new Date(parsed.data.sold_at);
  if (Number.isNaN(soldAt.getTime())) {
    return { error: "Enter a valid date" };
  }

  const { error } = await auth.supabase.from("sales").insert({
    package_id: parsed.data.package_id,
    quantity: parsed.data.quantity,
    sold_at: soldAt.toISOString(),
    note: parsed.data.note?.trim() ? parsed.data.note.trim() : null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/sales");
  return { success: "Manual sale recorded." };
}

export async function deleteSale(id: string): Promise<ActionState> {
  const auth = await requireAdmin();
  if (!auth.ok) return { error: auth.error };

  const { error } = await auth.supabase.from("sales").delete().eq("id", id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/sales");
  return {};
}
