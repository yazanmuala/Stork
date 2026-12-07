import { notFound } from "next/navigation";
import { updateSupplier } from "@/actions/suppliers";
import { createClient } from "@/lib/supabase/server";
import { type Supplier } from "@/lib/types";
import { AppShell } from "@/components/app-shell";
import { SupplierForm } from "@/components/supplier-form";

export default async function EditSupplierPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("suppliers")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!data) notFound();

  const supplier = data as Supplier;

  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight text-slate-900">
        Edit supplier
      </h1>
      <SupplierForm
        supplier={supplier}
        action={updateSupplier.bind(null, supplier.id)}
      />
    </AppShell>
  );
}
