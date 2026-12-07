"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { CartProvider, useCart } from "@/components/cart-provider";
import { Button } from "@/components/ui/button";
import { SignOutButton } from "@/components/sign-out-button";

function ShopHeader() {
  const { count } = useCart();

  return (
    <>
      <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-sm text-amber-900">
        Admin preview — orders are saved as <strong>preview</strong> and do not
        count in dashboard metrics.
      </div>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
          <Link
            href="/shop"
            className="text-lg font-semibold tracking-tight text-teal-800"
          >
            Shop preview
          </Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard">Dashboard</Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link href="/shop/cart" className="gap-2">
                <ShoppingBag className="h-4 w-4" />
                Cart{count > 0 ? ` (${count})` : ""}
              </Link>
            </Button>
            <SignOutButton />
          </div>
        </div>
      </header>
    </>
  );
}

export function ShopShell({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <div className="min-h-full bg-[radial-gradient(ellipse_at_top,_#ecfdf5_0%,_#f8fafc_45%,_#f1f5f9_100%)]">
        <ShopHeader />
        <main className="mx-auto w-full max-w-4xl px-4 py-6 pb-16">
          {children}
        </main>
      </div>
    </CartProvider>
  );
}
