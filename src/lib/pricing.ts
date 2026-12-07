import { type PackageItem } from "@/lib/types";

export function computePackageCost(items: PackageItem[]) {
  return items.reduce((sum, item) => {
    const cost = Number(item.products?.cost ?? 0);
    return sum + cost * Number(item.quantity);
  }, 0);
}

export function computePackagePrice(
  items: PackageItem[],
  overridePrice: number | null | undefined,
) {
  if (overridePrice != null && Number.isFinite(Number(overridePrice))) {
    return Number(overridePrice);
  }

  return items.reduce((sum, item) => {
    const product = item.products;
    const unit =
      product?.selling_price != null
        ? Number(product.selling_price)
        : Number(product?.cost ?? 0);
    return sum + unit * Number(item.quantity);
  }, 0);
}

export function computeProfit(price: number, cost: number) {
  return price - cost;
}
