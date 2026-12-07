import { CheckoutForm } from "@/components/checkout-form";

export default function ShopCheckoutPage() {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight text-slate-900">
        Checkout
      </h1>
      <CheckoutForm />
    </div>
  );
}
