import {
  createAdminProductApi,
  deleteAdminProductApi,
  fetchAdminProductsApi,
  updateAdminProductApi,
} from "~/features/shop/api/endpoints";
import { ApiError, isMockMode } from "~/features/shop/api/http";
import { MOCK_PRODUCTS } from "./mock-products";
import type { AdminProduct } from "./product.types";

let adminProductsStore: AdminProduct[] = isMockMode() ? [...MOCK_PRODUCTS] : [];
let hydratedFromApi = false;
let syncingProducts = false;
let storeVersion = 0;
const listeners = new Set<() => void>();

export function formatAdminProductError(
  error: unknown,
  fallback = "Terjadi kesalahan saat menyimpan produk ke server.",
): string {
  if (error instanceof ApiError) {
    if (error.errors) {
      const details = Object.values(error.errors)
        .flat()
        .map((msg) => msg.trim())
        .filter(Boolean);
      if (details.length > 0) {
        return Array.from(new Set(details)).join(" ");
      }
    }
    if (error.message.trim() !== "") {
      return error.message;
    }
  }
  if (error instanceof Error && error.message.trim() !== "") {
    return error.message;
  }
  return fallback;
}

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function broadcastProductsUpdate() {
  if (
    typeof window === "undefined" ||
    typeof BroadcastChannel === "undefined"
  ) {
    return;
  }
  try {
    const channel = new BroadcastChannel("delysa-realtime");
    channel.postMessage({ topic: "products", at: Date.now() });
    channel.close();
  } catch {
    // ignore unsupported contexts
  }
}

export async function refreshAdminProductsFromApi(): Promise<void> {
  if (typeof window === "undefined" || isMockMode() || syncingProducts) return;
  syncingProducts = true;
  const requestVersion = storeVersion;
  try {
    const remote = await fetchAdminProductsApi();
    // Abaikan respons GET lama bila mutasi (create/update/delete) selesai lebih dulu.
    if (!Array.isArray(remote) || storeVersion !== requestVersion) {
      return;
    }
    adminProductsStore = remote;
    hydratedFromApi = true;
    notifyListeners();
  } catch {
    // Abaikan jika belum login sebagai admin/store_owner.
  } finally {
    syncingProducts = false;
  }
}

export function getAdminProducts(): AdminProduct[] {
  if (!hydratedFromApi && typeof window !== "undefined" && !isMockMode()) {
    hydratedFromApi = true;
    void refreshAdminProductsFromApi();
  }
  return adminProductsStore;
}

export function getAdminProductById(
  idOrSku: number | string,
): AdminProduct | undefined {
  const numericId =
    typeof idOrSku === "number" ? idOrSku : Number.parseInt(idOrSku, 10);
  return adminProductsStore.find(
    (item) =>
      item.id === numericId ||
      item.sku.toLowerCase() === String(idOrSku).toLowerCase() ||
      item.slug?.toLowerCase() === String(idOrSku).toLowerCase(),
  );
}

export function setAdminProducts(
  updater: AdminProduct[] | ((current: AdminProduct[]) => AdminProduct[]),
): AdminProduct[] {
  storeVersion += 1;
  adminProductsStore =
    typeof updater === "function" ? updater(adminProductsStore) : updater;
  notifyListeners();
  return adminProductsStore;
}

export async function addAdminProduct(
  product: Omit<AdminProduct, "id"> & { id?: number },
  imageFile?: File | null,
): Promise<AdminProduct> {
  if (isMockMode()) {
    const nextId =
      product.id ??
      Math.max(0, ...adminProductsStore.map((item) => item.id)) + 1;
    const mockImageUrl =
      imageFile &&
      typeof URL !== "undefined" &&
      typeof URL.createObjectURL === "function"
        ? URL.createObjectURL(imageFile)
        : product.imageUrl;
    const created: AdminProduct = {
      ...product,
      imageUrl: mockImageUrl,
      id: nextId,
    };
    storeVersion += 1;
    adminProductsStore = [created, ...adminProductsStore];
    notifyListeners();
    return created;
  }

  const { id: _ignored, ...payload } = product;
  const serverProduct = await createAdminProductApi(payload, imageFile);
  storeVersion += 1;
  hydratedFromApi = true;
  adminProductsStore = [
    serverProduct,
    ...adminProductsStore.filter((item) => item.id !== serverProduct.id),
  ];
  notifyListeners();
  broadcastProductsUpdate();
  return serverProduct;
}

export async function updateAdminProduct(
  id: number,
  updates: Partial<Omit<AdminProduct, "id">>,
  imageFile?: File | null,
): Promise<AdminProduct | undefined> {
  if (isMockMode()) {
    const mockFileUrl =
      imageFile &&
      typeof URL !== "undefined" &&
      typeof URL.createObjectURL === "function"
        ? URL.createObjectURL(imageFile)
        : undefined;
    let updatedItem: AdminProduct | undefined;
    adminProductsStore = adminProductsStore.map((item) => {
      if (item.id !== id) return item;
      updatedItem = {
        ...item,
        ...updates,
        ...(mockFileUrl !== undefined ? { imageUrl: mockFileUrl } : {}),
        id: item.id,
      };
      return updatedItem;
    });
    if (updatedItem) {
      storeVersion += 1;
      notifyListeners();
    }
    return updatedItem;
  }

  const serverProduct = await updateAdminProductApi(id, updates, imageFile);
  storeVersion += 1;
  hydratedFromApi = true;
  const exists = adminProductsStore.some((item) => item.id === id);
  adminProductsStore = exists
    ? adminProductsStore.map((item) => (item.id === id ? serverProduct : item))
    : [serverProduct, ...adminProductsStore];
  notifyListeners();
  broadcastProductsUpdate();
  return serverProduct;
}

export async function removeAdminProduct(id: number): Promise<void> {
  if (isMockMode()) {
    storeVersion += 1;
    adminProductsStore = adminProductsStore.filter((item) => item.id !== id);
    notifyListeners();
    return;
  }

  await deleteAdminProductApi(id);
  storeVersion += 1;
  hydratedFromApi = true;
  adminProductsStore = adminProductsStore.filter((item) => item.id !== id);
  notifyListeners();
  broadcastProductsUpdate();
}

export function resetAdminProducts(): AdminProduct[] {
  storeVersion += 1;
  hydratedFromApi = false;
  syncingProducts = false;
  adminProductsStore = isMockMode() ? [...MOCK_PRODUCTS] : [];
  notifyListeners();
  return adminProductsStore;
}

export function subscribeAdminProducts(listener: () => void): () => void {
  if (!hydratedFromApi && typeof window !== "undefined" && !isMockMode()) {
    hydratedFromApi = true;
    void refreshAdminProductsFromApi();
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function slugifyProductName(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Sanitasi slug saat diketik manual (onChange): mempertahankan tanda hubung
 * di ujung teks agar pengguna bisa mengetik `buket-mawar` atau menekan spasi.
 */
export function sanitizeSlugInput(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+/, "");
}

export function generateProductSku(name: string, category: string): string {
  const categoryPrefix: Record<string, string> = {
    Buket: "BKT",
    "Standing Flower": "STD",
    "Bloom Box": "BOX",
    "Single Stem": "STM",
    Wisuda: "WSD",
    Mawar: "MWR",
    Anggrek: "ANG",
    Kado: "KDO",
    Papan: "PPN",
    Meja: "MJA",
  };
  const prefix = categoryPrefix[category] ?? "PRD";
  const words = name
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const code =
    words
      .slice(0, 2)
      .map((w) => w.slice(0, 3))
      .join("-") || "NEW";
  return `DF-${prefix}-${code}`;
}

export function getDefaultStockUnit(category: string): string {
  switch (category) {
    case "Bloom Box":
    case "Kado":
      return "Box";
    case "Standing Flower":
    case "Papan":
      return "Papan";
    case "Single Stem":
      return "Tangkai";
    case "Anggrek":
      return "Pot";
    case "Meja":
      return "Vas";
    default:
      return "Buket";
  }
}
