import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "~/features/shop/api/http";
import type { AdminProduct } from "./product.types";

const apiMocks = vi.hoisted(() => ({
  isMockMode: vi.fn(() => false),
  fetchAdminProductsApi: vi.fn<() => Promise<AdminProduct[]>>(),
  createAdminProductApi:
    vi.fn<
      (
        payload: Omit<AdminProduct, "id">,
        imageFile?: File | null,
      ) => Promise<AdminProduct>
    >(),
  updateAdminProductApi:
    vi.fn<
      (
        id: number,
        updates: Partial<Omit<AdminProduct, "id">>,
        imageFile?: File | null,
      ) => Promise<AdminProduct>
    >(),
  deleteAdminProductApi: vi.fn<(id: number) => Promise<void>>(),
}));

vi.mock("~/features/shop/api/http", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("~/features/shop/api/http")>();
  return {
    ...actual,
    isMockMode: () => apiMocks.isMockMode(),
  };
});

vi.mock("~/features/shop/api/endpoints", () => ({
  fetchAdminProductsApi: () => apiMocks.fetchAdminProductsApi(),
  createAdminProductApi: (
    payload: Omit<AdminProduct, "id">,
    imageFile?: File | null,
  ) => apiMocks.createAdminProductApi(payload, imageFile),
  updateAdminProductApi: (
    id: number,
    updates: Partial<Omit<AdminProduct, "id">>,
    imageFile?: File | null,
  ) => apiMocks.updateAdminProductApi(id, updates, imageFile),
  deleteAdminProductApi: (id: number) => apiMocks.deleteAdminProductApi(id),
}));

import {
  addAdminProduct,
  formatAdminProductError,
  getAdminProducts,
  refreshAdminProductsFromApi,
  removeAdminProduct,
  resetAdminProducts,
  setAdminProducts,
  updateAdminProduct,
} from "./product-store";

const EXISTING_PRODUCT: AdminProduct = {
  id: 10,
  name: "Buket Mawar Klasik",
  sku: "DF-MWR-010",
  slug: "buket-mawar-klasik",
  category: "Mawar",
  price: 150000,
  stock: 8,
  stockUnit: "Buket",
  minThreshold: 5,
  sales: 12,
  rating: 4.9,
  imageUrl: "https://example.com/mawar.jpg",
  isPublished: true,
};

const NEW_PAYLOAD: Omit<AdminProduct, "id"> = {
  name: "Buket Anggrek Putih",
  sku: "DF-ANG-099",
  slug: "buket-anggrek-putih",
  category: "Anggrek",
  price: 350000,
  stock: 5,
  stockUnit: "Pot",
  minThreshold: 2,
  sales: 0,
  rating: 5.0,
  imageUrl: "blob:http://localhost:3000/temp",
  isPublished: true,
};

describe("product-store async API mutations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.isMockMode.mockReturnValue(false);
    apiMocks.fetchAdminProductsApi.mockResolvedValue([EXISTING_PRODUCT]);
    resetAdminProducts();
  });

  it("awaits createAdminProductApi and stores only the confirmed server product", async () => {
    const serverProduct: AdminProduct = {
      ...NEW_PAYLOAD,
      id: 42,
      imageUrl: "http://localhost:8000/storage/products/anggrek.jpg",
    };

    let resolveCreate!: (value: AdminProduct) => void;
    apiMocks.createAdminProductApi.mockReturnValue(
      new Promise<AdminProduct>((resolve) => {
        resolveCreate = resolve;
      }),
    );

    setAdminProducts([EXISTING_PRODUCT]);
    const file = new File(["img"], "anggrek.jpg", { type: "image/jpeg" });
    const pending = addAdminProduct(NEW_PAYLOAD, file);

    // Before server responds, no fake optimistic tempId or blob URL is inserted.
    expect(getAdminProducts()).toEqual([EXISTING_PRODUCT]);

    resolveCreate(serverProduct);
    const result = await pending;

    expect(result).toEqual(serverProduct);
    expect(getAdminProducts().map((p) => p.id)).toEqual([42, 10]);
    expect(getAdminProducts()[0]?.imageUrl).toBe(
      "http://localhost:8000/storage/products/anggrek.jpg",
    );
  });

  it("propagates API validation errors on create without corrupting the store", async () => {
    setAdminProducts([EXISTING_PRODUCT]);
    const validationError = new ApiError(
      422,
      "The sku has already been taken.",
      {
        errors: { sku: ["SKU sudah digunakan produk lain."] },
      },
    );
    apiMocks.createAdminProductApi.mockRejectedValue(validationError);

    await expect(addAdminProduct(NEW_PAYLOAD)).rejects.toThrow(
      "The sku has already been taken.",
    );
    expect(getAdminProducts()).toEqual([EXISTING_PRODUCT]);
  });

  it("prevents stale in-flight refresh GET from overwriting a newly created product", async () => {
    setAdminProducts([EXISTING_PRODUCT]);

    let resolveRefresh!: (value: AdminProduct[]) => void;
    apiMocks.fetchAdminProductsApi.mockReturnValue(
      new Promise<AdminProduct[]>((resolve) => {
        resolveRefresh = resolve;
      }),
    );

    const serverProduct: AdminProduct = {
      ...NEW_PAYLOAD,
      id: 77,
      imageUrl: "http://localhost:8000/storage/products/new.jpg",
    };
    apiMocks.createAdminProductApi.mockResolvedValue(serverProduct);

    const refreshPromise = refreshAdminProductsFromApi();
    await addAdminProduct(NEW_PAYLOAD);

    // Now the stale GET (which started before create) resolves without id 77.
    resolveRefresh([EXISTING_PRODUCT]);
    await refreshPromise;

    // Newly created product must still be present!
    expect(getAdminProducts().map((p) => p.id)).toEqual([77, 10]);
  });

  it("awaits updateAdminProductApi and propagates errors cleanly", async () => {
    setAdminProducts([EXISTING_PRODUCT]);
    apiMocks.updateAdminProductApi.mockRejectedValue(
      new ApiError(422, "Validation failed", {
        errors: { slug: ["Slug sudah terpakai."] },
      }),
    );

    await expect(
      updateAdminProduct(10, { name: "Updated Name" }),
    ).rejects.toThrow("Validation failed");
    expect(getAdminProducts()[0]?.name).toBe("Buket Mawar Klasik");

    const updatedServer: AdminProduct = {
      ...EXISTING_PRODUCT,
      name: "Buket Mawar Premium",
    };
    apiMocks.updateAdminProductApi.mockResolvedValue(updatedServer);
    const result = await updateAdminProduct(10, {
      name: "Buket Mawar Premium",
    });

    expect(result).toEqual(updatedServer);
    expect(getAdminProducts()[0]?.name).toBe("Buket Mawar Premium");
  });

  it("awaits deleteAdminProductApi and keeps item if deletion fails", async () => {
    setAdminProducts([EXISTING_PRODUCT]);
    apiMocks.deleteAdminProductApi.mockRejectedValue(
      new ApiError(500, "Server error"),
    );

    await expect(removeAdminProduct(10)).rejects.toThrow("Server error");
    expect(getAdminProducts()).toHaveLength(1);

    apiMocks.deleteAdminProductApi.mockResolvedValue(undefined);
    await removeAdminProduct(10);
    expect(getAdminProducts()).toHaveLength(0);
  });

  it("formats ApiError validation details and generic errors clearly", () => {
    const fieldErr = new ApiError(422, "Validation error", {
      errors: {
        sku: ["The sku has already been taken."],
        image: ["The image must not be greater than 5120 kilobytes."],
      },
    });
    expect(formatAdminProductError(fieldErr)).toBe(
      "The sku has already been taken. The image must not be greater than 5120 kilobytes.",
    );

    expect(formatAdminProductError(new Error("Network offline"))).toBe(
      "Network offline",
    );
    expect(formatAdminProductError(null, "Fallback error")).toBe(
      "Fallback error",
    );
  });

  it("creates a persistent blob preview URL when uploading imageFile in mock mode", async () => {
    apiMocks.isMockMode.mockReturnValue(true);
    resetAdminProducts();

    const file = new File(["bytes"], "mock.png", { type: "image/png" });
    const created = await addAdminProduct(
      { ...NEW_PAYLOAD, imageUrl: undefined },
      file,
    );

    expect(created.imageUrl).toBe("blob:mock-preview");
    expect(getAdminProducts()[0]?.imageUrl).toBe("blob:mock-preview");
  });
});
