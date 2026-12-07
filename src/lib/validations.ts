import { z } from "zod";

export const productSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  cost: z.coerce.number().min(0, "Cost must be 0 or greater"),
  selling_price: z
    .string()
    .optional()
    .transform((v) => {
      if (v == null || v.trim() === "") return null;
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    })
    .pipe(z.number().min(0).nullable()),
  supplier_id: z.preprocess(
    (v) => (typeof v === "string" && v.trim() ? v.trim() : null),
    z.string().uuid().nullable(),
  ),
  supplier_url: z.preprocess(
    (v) => (typeof v === "string" && v.trim() ? v.trim() : null),
    z.string().url("Enter a valid supplier URL").nullable(),
  ),
});

export const packageItemSchema = z.object({
  product_id: z.string().uuid(),
  quantity: z.coerce.number().positive("Quantity must be greater than 0"),
});

export const packageSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  description: z
    .string()
    .trim()
    .max(500)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
  selling_price: z
    .string()
    .optional()
    .transform((v) => {
      if (v == null || v.trim() === "") return null;
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    })
    .pipe(z.number().min(0).nullable()),
  items: z
    .array(packageItemSchema)
    .min(1, "Add at least one product to the package"),
});

export const saleSchema = z.object({
  package_id: z.string().uuid("Choose a package"),
  quantity: z.coerce.number().int().positive("Quantity must be at least 1"),
  sold_at: z.string().min(1, "Date is required"),
  note: z.string().trim().max(200).optional().or(z.literal("")),
});

export const supplierSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  contact_phone: z.preprocess(
    (v) => (typeof v === "string" && v.trim() ? v.trim() : null),
    z.string().max(40).nullable(),
  ),
  contact_email: z.preprocess(
    (v) => (typeof v === "string" && v.trim() ? v.trim() : null),
    z.string().email("Enter a valid email").nullable(),
  ),
  notes: z.preprocess(
    (v) => (typeof v === "string" && v.trim() ? v.trim() : null),
    z.string().max(500).nullable(),
  ),
});

export const checkoutSchema = z.object({
  customer_name: z.string().trim().min(1, "Name is required").max(120),
  customer_phone: z.string().trim().min(4, "Phone is required").max(40),
  customer_address: z
    .string()
    .trim()
    .max(300)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
  note: z
    .string()
    .trim()
    .max(300)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
  items: z
    .array(
      z.object({
        package_id: z.string().uuid(),
        quantity: z.coerce.number().int().positive(),
      }),
    )
    .min(1, "Cart is empty"),
});

export const orderStatusSchema = z.enum([
  "pending",
  "ordered",
  "shipped",
  "delivered",
  "cancelled",
]);

export const orderShippingSchema = z.object({
  send_on: z.preprocess(
    (v) => (typeof v === "string" && v.trim() ? v.trim() : null),
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid ship date")
      .nullable(),
  ),
  location: z.preprocess(
    (v) => (typeof v === "string" && v.trim() ? v.trim() : null),
    z.string().max(80, "Location is too long").nullable(),
  ),
});

const calendarLineSchema = z
  .object({
    kind: z.enum(["package", "product"]),
    id: z.string().uuid("Choose an item"),
    quantity: z.coerce.number().int().positive("Quantity must be at least 1"),
  })
  .transform((line) =>
    line.kind === "package"
      ? {
          kind: "package" as const,
          package_id: line.id,
          product_id: null as null,
          quantity: line.quantity,
        }
      : {
          kind: "product" as const,
          package_id: null as null,
          product_id: line.id,
          quantity: line.quantity,
        },
  );

export const calendarShipmentSchema = z.object({
  customer_name: z.string().trim().min(1, "Name is required").max(120),
  customer_phone: z.string().trim().min(4, "Phone is required").max(40),
  location: z.string().trim().min(1, "Location is required").max(80),
  send_on: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a ship date"),
  customer_address: z.preprocess(
    (v) => (typeof v === "string" && v.trim() ? v.trim() : null),
    z.string().max(300).nullable(),
  ),
  note: z.preprocess(
    (v) => (typeof v === "string" && v.trim() ? v.trim() : null),
    z.string().max(300).nullable(),
  ),
  items: z.array(calendarLineSchema).min(1, "Add at least one package or product"),
});

export type ProductInput = z.infer<typeof productSchema>;
export type PackageInput = z.infer<typeof packageSchema>;
export type SaleInput = z.infer<typeof saleSchema>;
export type SupplierInput = z.infer<typeof supplierSchema>;
