import Link from "next/link";
import { Plus, Pencil, Truck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { type Supplier } from "@/lib/types";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DeleteSupplierButton } from "@/components/delete-supplier-button";

export default async function SuppliersPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("suppliers")
    .select("*")
    .order("name", { ascending: true });

  const suppliers = (data ?? []) as Supplier[];

  return (
    <AppShell>
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Suppliers
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Dropshipping partners you order from.
          </p>
        </div>
        <Button asChild>
          <Link href="/suppliers/new">
            <Plus className="h-4 w-4" />
            Add
          </Link>
        </Button>
      </div>

      {error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error.message} — run supabase/add-dropshipping.sql
        </p>
      ) : null}

      {suppliers.length === 0 && !error ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3 py-10">
            <Truck className="h-8 w-8 text-slate-300" />
            <p className="text-slate-700">No suppliers yet.</p>
            <Button asChild>
              <Link href="/suppliers/new">Add supplier</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {suppliers.map((supplier) => (
            <li key={supplier.id}>
              <Card>
                <CardContent className="flex items-start justify-between gap-3 py-5">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">
                      {supplier.name}
                    </p>
                    {supplier.contact_phone ? (
                      <p className="mt-1 text-sm text-slate-600">
                        {supplier.contact_phone}
                      </p>
                    ) : null}
                    {supplier.contact_email ? (
                      <p className="text-sm text-slate-600">
                        {supplier.contact_email}
                      </p>
                    ) : null}
                    {supplier.notes ? (
                      <p className="mt-2 text-xs text-slate-500">
                        {supplier.notes}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0">
                    <Button asChild variant="ghost" size="icon" aria-label="Edit">
                      <Link href={`/suppliers/${supplier.id}/edit`}>
                        <Pencil className="h-4 w-4" />
                      </Link>
                    </Button>
                    <DeleteSupplierButton
                      id={supplier.id}
                      name={supplier.name}
                    />
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
