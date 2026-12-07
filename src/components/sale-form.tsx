"use client";

import { useActionState, useEffect, useRef } from "react";
import { createSale } from "@/actions/sales";
import { type Package } from "@/lib/types";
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

function todayInputValue() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 10);
}

export function SaleForm({ packages }: { packages: Package[] }) {
  const [state, formAction, pending] = useActionState(createSale, {});
  const formRef = useRef<HTMLFormElement>(null);
  const prevSuccess = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (state.success && state.success !== prevSuccess.current) {
      formRef.current?.reset();
    }
    prevSuccess.current = state.success;
  }, [state.success]);

  if (packages.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No packages yet</CardTitle>
          <CardDescription>
            Create a package first, then log how many you sell.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Record a sale</CardTitle>
        <CardDescription>
          Log how many packages you sold and when.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form ref={formRef} action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="package_id">Package</Label>
            <select
              id="package_id"
              name="package_id"
              required
              defaultValue=""
              className="flex h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30"
            >
              <option value="" disabled>
                Select package
              </option>
              {packages.map((pkg) => (
                <option key={pkg.id} value={pkg.id}>
                  {pkg.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity sold</Label>
              <Input
                id="quantity"
                name="quantity"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                required
                defaultValue="1"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sold_at">Date</Label>
              <Input
                id="sold_at"
                name="sold_at"
                type="date"
                required
                defaultValue={todayInputValue()}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="note">Note (optional)</Label>
            <Input
              id="note"
              name="note"
              placeholder="e.g. Market stall, wholesale order"
            />
          </div>
          {state.error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {state.error}
            </p>
          ) : null}
          {state.success ? (
            <p className="rounded-lg bg-teal-50 px-3 py-2 text-sm text-teal-800">
              {state.success}
            </p>
          ) : null}
          <Button type="submit" className="w-full sm:w-auto" disabled={pending}>
            {pending ? "Saving…" : "Add sale"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
