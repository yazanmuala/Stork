"use client";

import { useState } from "react";
import { useCart } from "@/components/cart-provider";
import { Button } from "@/components/ui/button";

export function AddToCartButton({
  packageId,
  name,
  unitPrice,
  imageUrl,
}: {
  packageId: string;
  name: string;
  unitPrice: number;
  imageUrl?: string | null;
}) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  return (
    <Button
      type="button"
      className="w-full"
      onClick={() => {
        addItem({ packageId, name, unitPrice, imageUrl });
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1200);
      }}
    >
      {added ? "Added" : "Add to cart"}
    </Button>
  );
}
