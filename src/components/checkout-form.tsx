"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { placeOrder } from "@/actions/orders";
import { useCart } from "@/components/cart-provider";
import { formatCurrency } from "@/lib/utils";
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

export function CheckoutForm() {
  const { items, total, clear } = useCart();
  const [state, formAction, pending] = useActionState(placeOrder, {});
  const router = useRouter();

  useEffect(() => {
    if (state.success && state.orderId) {
      clear();
      router.push(`/shop/thanks?order=${state.orderId}`);
    }
  }, [state.success, state.orderId, clear, router]);

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-sm text-slate-500">
          Your cart is empty.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
      <Card>
        <CardHeader>
          <CardTitle>Preview checkout</CardTitle>
          <CardDescription>
            Saves a preview order for admin testing (excluded from dashboard
            metrics).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="space-y-4">
            <input
              type="hidden"
              name="cart_json"
              value={JSON.stringify(
                items.map((item) => ({
                  package_id: item.packageId,
                  quantity: item.quantity,
                })),
              )}
            />
            <div className="space-y-2">
              <Label htmlFor="customer_name">Full name</Label>
              <Input id="customer_name" name="customer_name" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="customer_phone">Phone</Label>
              <Input id="customer_phone" name="customer_phone" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="customer_address">Address</Label>
              <Input
                id="customer_address"
                name="customer_address"
                placeholder="City, street, building"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="note">Note</Label>
              <Input id="note" name="note" placeholder="Optional" />
            </div>
            {state.error ? (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {state.error}
              </p>
            ) : null}
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? "Placing order…" : "Place order"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Order summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {items.map((item) => (
            <div key={item.packageId} className="flex justify-between gap-3">
              <span>
                {item.quantity}× {item.name}
              </span>
              <span className="tabular-nums">
                {formatCurrency(item.unitPrice * item.quantity)}
              </span>
            </div>
          ))}
          <div className="flex justify-between border-t border-slate-200 pt-3 font-semibold">
            <span>Total</span>
            <span className="tabular-nums text-teal-800">
              {formatCurrency(total)}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
