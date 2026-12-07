"use client";

import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/components/cart-provider";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function CartPageClient() {
  const { items, setQuantity, removeItem, total } = useCart();

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-3 py-10">
          <p className="text-slate-700">Your cart is empty.</p>
          <Button asChild>
            <Link href="/shop">Browse packages</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.packageId}>
            <Card>
              <CardContent className="flex items-center gap-3 py-4">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                  {item.imageUrl ? (
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-slate-900">
                    {item.name}
                  </p>
                  <p className="text-sm tabular-nums text-teal-800">
                    {formatCurrency(item.unitPrice)}
                  </p>
                </div>
                <Input
                  type="number"
                  min={1}
                  className="w-20"
                  value={item.quantity}
                  onChange={(e) =>
                    setQuantity(item.packageId, Number(e.target.value) || 1)
                  }
                />
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => removeItem(item.packageId)}
                >
                  Remove
                </Button>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
      <Card>
        <CardContent className="flex items-center justify-between gap-3 py-4">
          <p className="font-semibold text-slate-900">
            Total {formatCurrency(total)}
          </p>
          <Button asChild>
            <Link href="/shop/checkout">Checkout</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
