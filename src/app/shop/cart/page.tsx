import { CartPageClient } from "@/components/cart-page-client";

export default function ShopCartPage() {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight text-slate-900">
        Cart
      </h1>
      <CartPageClient />
    </div>
  );
}
