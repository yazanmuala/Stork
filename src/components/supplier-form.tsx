"use client";

import { useActionState } from "react";
import Link from "next/link";
import { type ActionState } from "@/actions/suppliers";
import { type Supplier } from "@/lib/types";
import { cn } from "@/lib/utils";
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

type SupplierFormProps = {
  supplier?: Supplier;
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
};

export function SupplierForm({ supplier, action }: SupplierFormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  const isEdit = Boolean(supplier);
  const values = state.values;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isEdit ? "Edit supplier" : "New supplier"}</CardTitle>
        <CardDescription>
          Who you buy from for dropshipping orders.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="name">Name *</Label>
            <Input
              id="name"
              name="name"
              required
              defaultValue={values?.name ?? supplier?.name ?? ""}
              placeholder="Supplier name"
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
              <Label htmlFor="contact_phone">Phone</Label>
              <Input
                id="contact_phone"
                name="contact_phone"
                defaultValue={
                  values?.contact_phone ?? supplier?.contact_phone ?? ""
                }
                placeholder="07xxxxxxxx"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contact_email">Email</Label>
              <Input
                id="contact_email"
                name="contact_email"
                type="email"
                defaultValue={
                  values?.contact_email ?? supplier?.contact_email ?? ""
                }
                placeholder="supplier@example.com"
                aria-invalid={Boolean(state.fieldErrors?.contact_email)}
                className={cn(
                  state.fieldErrors?.contact_email &&
                    "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/30",
                )}
              />
              {state.fieldErrors?.contact_email ? (
                <p className="text-sm text-red-600">
                  {state.fieldErrors.contact_email}
                </p>
              ) : null}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Input
              id="notes"
              name="notes"
              defaultValue={values?.notes ?? supplier?.notes ?? ""}
              placeholder="Payment terms, WhatsApp, etc."
            />
          </div>
          {state.error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {state.error}
            </p>
          ) : null}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button asChild variant="outline">
              <Link href="/suppliers">Cancel</Link>
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : isEdit ? "Save changes" : "Add supplier"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
