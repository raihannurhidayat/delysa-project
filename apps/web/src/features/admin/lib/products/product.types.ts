export type ProductStockStatus = "aman" | "menipis" | "habis";

export type AdminProduct = {
  id: number;
  name: string;
  sku: string;
  slug?: string;
  category: string;
  price: number;
  stock: number;
  stockUnit: string;
  minThreshold: number;
  sales: number;
  rating: number;
  imageUrl?: string | null;
  isPublished: boolean;
  isCustomizable?: boolean;
  description?: string;
  botanicalTags?: string[];
};

/** Status publik produk: "live" = dipublikasi & tampil di shop, "private" = tidak dipublikasi. */
export type ProductPublicStatus = "live" | "private";

/** Nilai filter status publik; "all" menampilkan semua status. */
export type ProductPublicStatusFilter = ProductPublicStatus | "all";

export const PRODUCT_PUBLIC_STATUS_OPTIONS: {
  value: ProductPublicStatus;
  label: string;
}[] = [
  { value: "live", label: "Live" },
  { value: "private", label: "Private" },
];

export type ProductStockFilter = "all" | ProductStockStatus;

export type ProductFilters = {
  search: string;
  category: string;
  stockStatus: ProductStockFilter;
  publicStatus: ProductPublicStatusFilter;
};

export const DEFAULT_PRODUCT_FILTERS: ProductFilters = {
  search: "",
  category: "all",
  stockStatus: "all",
  publicStatus: "all",
};

export const PRODUCT_CATEGORIES = [
  "Wisuda",
  "Mawar",
  "Anggrek",
  "Kado",
  "Papan",
  "Meja",
  "Buket",
  "Standing Flower",
  "Bloom Box",
  "Single Stem",
] as const;

export const PRODUCT_CATEGORY_LABELS: Record<string, string> = {
  Wisuda: "Buket Wisuda",
  Mawar: "Buket Mawar",
  Anggrek: "Anggrek & Pot",
  Kado: "Buket Kado, Snack & Uang",
  Papan: "Karangan & Papan Bunga",
  Meja: "Bunga Meja & Vas",
  Buket: "Signature Buket",
  "Standing Flower": "Grand Standing Flower",
  "Bloom Box": "Luxury Bloom Box",
  "Single Stem": "Botanical Single Stem",
};

export function mergeProductCategories(
  extraCategories: Iterable<string | null | undefined>,
): string[] {
  const merged: string[] = [...PRODUCT_CATEGORIES];
  const seen = new Set(merged.map((cat) => cat.toLowerCase()));

  for (const raw of extraCategories) {
    const cleaned = typeof raw === "string" ? raw.trim() : "";
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(cleaned);
    }
  }

  return merged;
}

export function getProductRevenue(product: AdminProduct): number {
  return product.price * product.sales;
}

export function getProductPublicStatus(
  product: AdminProduct,
): ProductPublicStatus {
  return product.isPublished ? "live" : "private";
}
