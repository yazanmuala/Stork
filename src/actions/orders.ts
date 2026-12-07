"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import {
  computePackageCost,
  computePackagePrice,
} from "@/lib/pricing";
import { type PackageItem } from "@/lib/types";
import {
  calendarShipmentSchema,
  checkoutSchema,
  orderShippingSchema,
  orderStatusSchema,
} from "@/lib/validations";

export type { ActionState };

function revalidateOrderViews() {
  revalidatePath("/orders");
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  revalidatePath("/shop");
}

export async function placeOrder(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireAdmin();
  if (!auth.ok) return { error: auth.error };

  let cartItems: { package_id: string; quantity: number }[] = [];
  try {
    cartItems = JSON.parse(String(formData.get("cart_json") ?? "[]"));
  } catch {
    return { error: "Invalid cart data" };
  }

  const parsed = checkoutSchema.safeParse({
    customer_name: formData.get("customer_name"),
    customer_phone: formData.get("customer_phone"),
    customer_address: formData.get("customer_address") ?? "",
    note: formData.get("note") ?? "",
    items: cartItems,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = auth.supabase;
  const packageIds = [...new Set(parsed.data.items.map((i) => i.package_id))];

  const { data: packagesData, error: packagesError } = await supabase
    .from("packages")
    .select(
      `
      id,
      name,
      selling_price,
      package_items (
        id,
        package_id,
        product_id,
        quantity,
        products (
          id,
          name,
          cost,
          selling_price,
          image_url
        )
      )
    `,
    )
    .in("id", packageIds);

  if (packagesError) return { error: packagesError.message };
  if (!packagesData || packagesData.length !== packageIds.length) {
    return { error: "One or more packages are unavailable" };
  }

  const packageMap = new Map(
    packagesData.map((pkg) => [
      pkg.id as string,
      {
        selling_price: pkg.selling_price as number | null,
        items: (pkg.package_items ?? []) as unknown as PackageItem[],
      },
    ]),
  );

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      customer_name: parsed.data.customer_name,
      customer_phone: parsed.data.customer_phone,
      customer_address: parsed.data.customer_address,
      note: parsed.data.note,
      status: "pending",
      source: "shop",
      is_preview: true,
    })
    .select("id")
    .single();

  if (orderError || !order) {
    return {
      error: orderError?.message.includes("is_preview")
        || orderError?.message.includes("source")
        ? `${orderError.message} — run supabase/add-order-source-preview.sql`
        : (orderError?.message ?? "Could not create order"),
    };
  }

  const lines = parsed.data.items.map((item) => {
    const pkg = packageMap.get(item.package_id)!;
    return {
      order_id: order.id,
      package_id: item.package_id,
      product_id: null,
      quantity: item.quantity,
      unit_price: computePackagePrice(pkg.items, pkg.selling_price),
      unit_cost: computePackageCost(pkg.items),
    };
  });

  const { error: itemsError } = await supabase.from("order_items").insert(lines);

  if (itemsError) {
    await supabase.from("orders").delete().eq("id", order.id);
    return { error: itemsError.message };
  }

  revalidateOrderViews();
  return { success: "Preview order saved", orderId: order.id };
}

export async function createCalendarShipment(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireAdmin();
  if (!auth.ok) return { error: auth.error };

  let rawItems: { kind: string; id: string; quantity: number }[] = [];
  try {
    rawItems = JSON.parse(String(formData.get("items_json") ?? "[]"));
  } catch {
    return { error: "Invalid items" };
  }

  const parsed = calendarShipmentSchema.safeParse({
    customer_name: formData.get("customer_name"),
    customer_phone: formData.get("customer_phone"),
    location: formData.get("location"),
    send_on: formData.get("send_on"),
    customer_address: formData.get("customer_address"),
    note: formData.get("note"),
    items: rawItems,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = auth.supabase;
  const packageIds = [
    ...new Set(
      parsed.data.items
        .filter((i) => i.kind === "package")
        .map((i) => i.package_id!),
    ),
  ];
  const productIds = [
    ...new Set(
      parsed.data.items
        .filter((i) => i.kind === "product")
        .map((i) => i.product_id!),
    ),
  ];

  const packageMap = new Map<
    string,
    { selling_price: number | null; items: PackageItem[] }
  >();
  const productMap = new Map<
    string,
    { cost: number; selling_price: number | null }
  >();

  if (packageIds.length > 0) {
    const { data: packagesData, error: packagesError } = await supabase
      .from("packages")
      .select(
        `
        id,
        selling_price,
        package_items (
          id,
          package_id,
          product_id,
          quantity,
          products (
            id,
            name,
            cost,
            selling_price,
            image_url
          )
        )
      `,
      )
      .in("id", packageIds);

    if (packagesError) return { error: packagesError.message };
    if (!packagesData || packagesData.length !== packageIds.length) {
      return { error: "One or more packages are unavailable" };
    }

    for (const pkg of packagesData) {
      packageMap.set(pkg.id as string, {
        selling_price: pkg.selling_price as number | null,
        items: (pkg.package_items ?? []) as unknown as PackageItem[],
      });
    }
  }

  if (productIds.length > 0) {
    const { data: productsData, error: productsError } = await supabase
      .from("products")
      .select("id, cost, selling_price")
      .in("id", productIds);

    if (productsError) return { error: productsError.message };
    if (!productsData || productsData.length !== productIds.length) {
      return { error: "One or more products are unavailable" };
    }

    for (const product of productsData) {
      productMap.set(product.id as string, {
        cost: Number(product.cost),
        selling_price:
          product.selling_price == null ? null : Number(product.selling_price),
      });
    }
  }

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      customer_name: parsed.data.customer_name,
      customer_phone: parsed.data.customer_phone,
      customer_address: parsed.data.customer_address,
      location: parsed.data.location,
      send_on: parsed.data.send_on,
      note: parsed.data.note,
      status: "pending",
      source: "admin",
      is_preview: false,
    })
    .select("id")
    .single();

  if (orderError || !order) {
    return {
      error: orderError?.message.includes("source")
        || orderError?.message.includes("is_preview")
        ? `${orderError.message} — run supabase/add-order-source-preview.sql`
        : (orderError?.message ?? "Could not create calendar entry"),
    };
  }

  const lines = parsed.data.items.map((item) => {
    if (item.kind === "package") {
      const pkg = packageMap.get(item.package_id!)!;
      return {
        order_id: order.id,
        package_id: item.package_id,
        product_id: null,
        quantity: item.quantity,
        unit_price: computePackagePrice(pkg.items, pkg.selling_price),
        unit_cost: computePackageCost(pkg.items),
      };
    }

    const product = productMap.get(item.product_id!)!;
    const unitPrice =
      product.selling_price != null ? product.selling_price : product.cost;
    return {
      order_id: order.id,
      package_id: null,
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: unitPrice,
      unit_cost: product.cost,
    };
  });

  const { error: itemsError } = await supabase.from("order_items").insert(lines);

  if (itemsError) {
    await supabase.from("orders").delete().eq("id", order.id);
    return {
      error: itemsError.message.includes("product_id")
        ? `${itemsError.message} — run supabase/add-order-product-lines.sql`
        : itemsError.message,
    };
  }

  revalidateOrderViews();
  return { success: "Added to calendar", orderId: order.id };
}

export async function updateOrderStatus(
  id: string,
  status: string,
): Promise<ActionState> {
  const auth = await requireAdmin();
  if (!auth.ok) return { error: auth.error };

  const parsed = orderStatusSchema.safeParse(status);
  if (!parsed.success) return { error: "Invalid status" };

  const { error } = await auth.supabase
    .from("orders")
    .update({ status: parsed.data })
    .eq("id", id);

  if (error) return { error: error.message };

  revalidateOrderViews();
  return { success: "Status updated" };
}

export async function updateOrderShipping(
  id: string,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireAdmin();
  if (!auth.ok) return { error: auth.error };

  const parsed = orderShippingSchema.safeParse({
    send_on: formData.get("send_on"),
    location: formData.get("location"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid shipping info" };
  }

  const { error } = await auth.supabase
    .from("orders")
    .update({
      send_on: parsed.data.send_on,
      location: parsed.data.location,
    })
    .eq("id", id);

  if (error) return { error: error.message };

  revalidateOrderViews();
  return { success: "Shipping schedule updated" };
}

export async function deleteOrder(id: string): Promise<ActionState> {
  const auth = await requireAdmin();
  if (!auth.ok) return { error: auth.error };

  const { error } = await auth.supabase.from("orders").delete().eq("id", id);

  if (error) return { error: error.message };

  revalidateOrderViews();
  return { success: "Order deleted" };
}
