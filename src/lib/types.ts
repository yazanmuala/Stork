export type Supplier = {
  id: string;
  name: string;
  contact_phone: string | null;
  contact_email: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type ProductImage = {
  id: string;
  product_id: string;
  url: string;
  sort_order: number;
  created_at?: string;
};

export type Product = {
  id: string;
  name: string;
  cost: number;
  selling_price: number | null;
  supplier_id: string | null;
  supplier_url: string | null;
  image_url: string | null;
  created_at: string;
  updated_at: string;
  suppliers?: Pick<Supplier, "id" | "name"> | null;
  product_images?: ProductImage[];
};

export type Package = {
  id: string;
  name: string;
  description: string | null;
  selling_price: number | null;
  created_at: string;
  updated_at: string;
};

export type PackageItem = {
  id: string;
  package_id: string;
  product_id: string;
  quantity: number;
  products?: Pick<
    Product,
    "id" | "name" | "cost" | "selling_price" | "image_url" | "supplier_id"
  > | null;
};

export type Sale = {
  id: string;
  package_id: string;
  quantity: number;
  sold_at: string;
  note: string | null;
  created_at: string;
  packages?: Pick<Package, "id" | "name"> | null;
};

export type PackageWithItems = Package & {
  package_items: PackageItem[];
  total_cost: number;
  total_price: number;
  profit: number;
};

export type OrderStatus =
  | "pending"
  | "ordered"
  | "shipped"
  | "delivered"
  | "cancelled";

export type OrderSource = "shop" | "admin";

export type Order = {
  id: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string | null;
  /** YYYY-MM-DD — day you ship to the customer */
  send_on: string | null;
  /** Short area / city for calendar (not full address) */
  location: string | null;
  source?: OrderSource;
  /** Shop preview / test orders — exclude from dashboard metrics */
  is_preview?: boolean;
  status: OrderStatus;
  note: string | null;
  created_at: string;
  updated_at: string;
};

export type OrderItem = {
  id: string;
  order_id: string;
  package_id: string | null;
  product_id: string | null;
  quantity: number;
  unit_price: number;
  unit_cost: number;
  packages?: Pick<Package, "id" | "name"> | null;
  products?: Pick<Product, "id" | "name"> | null;
};

export type OrderWithItems = Order & {
  order_items: OrderItem[];
  total_price: number;
  total_cost: number;
  profit: number;
};

export const ORDER_STATUSES: { value: OrderStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "ordered", label: "Ordered from supplier" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];
