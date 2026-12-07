import { createSupplier } from "@/actions/suppliers";
import { AppShell } from "@/components/app-shell";
import { SupplierForm } from "@/components/supplier-form";

export default function NewSupplierPage() {
  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight text-slate-900">
        Add supplier
      </h1>
      <SupplierForm action={createSupplier} />
    </AppShell>
  );
}
