"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import { supplierSchema } from "@/lib/validations";

export type { ActionState };

function parseSupplier(formData: FormData) {
  return supplierSchema.safeParse({
    name: formData.get("name"),
    contact_phone: formData.get("contact_phone") ?? "",
    contact_email: formData.get("contact_email") ?? "",
    notes: formData.get("notes") ?? "",
  });
}

function formValues(formData: FormData) {
  return {
    name: String(formData.get("name") ?? ""),
    contact_phone: String(formData.get("contact_phone") ?? ""),
    contact_email: String(formData.get("contact_email") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  };
}

export async function createSupplier(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireAdmin();
  if (!auth.ok) return { error: auth.error, values: formValues(formData) };

  const parsed = parseSupplier(formData);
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

  const { error } = await auth.supabase.from("suppliers").insert(parsed.data);

  if (error) return { error: error.message, values };

  revalidatePath("/suppliers");
  revalidatePath("/products");
  redirect("/suppliers");
}

export async function updateSupplier(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireAdmin();
  if (!auth.ok) return { error: auth.error, values: formValues(formData) };

  const parsed = parseSupplier(formData);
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

  const { error } = await auth.supabase
    .from("suppliers")
    .update(parsed.data)
    .eq("id", id);

  if (error) return { error: error.message, values };

  revalidatePath("/suppliers");
  revalidatePath("/products");
  redirect("/suppliers");
}

export async function deleteSupplier(id: string): Promise<ActionState> {
  const auth = await requireAdmin();
  if (!auth.ok) return { error: auth.error };

  const { error } = await auth.supabase.from("suppliers").delete().eq("id", id);

  if (error) return { error: error.message };

  revalidatePath("/suppliers");
  revalidatePath("/products");
  return {};
}
