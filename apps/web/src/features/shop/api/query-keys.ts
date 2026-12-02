import type { CatalogQuery } from "~/features/shop/types";

/**
 * Factory query key produk. Semua variabel yang dipakai queryFn
 * wajib masuk ke key (exhaustive-deps) agar cache terisolasi per filter.
 */
export const productQueries = {
  all: ["products"] as const,
  flashSale: () => [...productQueries.all, "flash-sale"] as const,
  bestSellers: () => [...productQueries.all, "best-sellers"] as const,
  newArrivals: () => [...productQueries.all, "new-arrivals"] as const,
  byCategory: (category: string) =>
    [...productQueries.all, "by-category", category] as const,
  filtered: (query: CatalogQuery) =>
    [...productQueries.all, "list", query] as const,
  counts: (query: Omit<CatalogQuery, "category" | "page">) =>
    [...productQueries.all, "counts", query] as const,
  detail: (slug: string) =>
    [...productQueries.all, "detail", slug.toLowerCase()] as const,
};

export const orderQueries = {
  all: ["orders"] as const,
  create: () => [...orderQueries.all, "create"] as const,
  uploadProof: (orderId: number) =>
    [...orderQueries.all, "proof", orderId] as const,
};

export const storeSettingsQueries = {
  all: ["store-settings"] as const,
  detail: () => [...storeSettingsQueries.all, "detail"] as const,
};
