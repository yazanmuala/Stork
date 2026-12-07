"use client";

import { useState, useTransition } from "react";
import { updateOrderShipping } from "@/actions/orders";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export function OrderShippingFields({
  orderId,
  sendOn,
  location,
}: {
  orderId: string;
  sendOn: string | null;
  location: string | null;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <form
        className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          const formData = new FormData(e.currentTarget);
          setError(null);
          setSuccess(null);
          startTransition(async () => {
            const result = await updateOrderShipping(orderId, formData);
            if (result.error) {
              setError(result.error);
              return;
            }
            setSuccess(result.success ?? "Saved");
          });
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor={`send_on_${orderId}`}>Ship to customer</Label>
          <Input
            id={`send_on_${orderId}`}
            name="send_on"
            type="date"
            defaultValue={sendOn ?? ""}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`location_${orderId}`}>Location</Label>
          <Input
            id={`location_${orderId}`}
            name="location"
            defaultValue={location ?? ""}
            placeholder="e.g. Amman — Abdoun"
            maxLength={80}
          />
        </div>
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </form>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {success ? <p className="text-sm text-teal-700">{success}</p> : null}
    </div>
  );
}
