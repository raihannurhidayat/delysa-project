import type { ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "~/features/shop/api/http";
import * as productStore from "../lib/products/product-store";
import { AdminProductEditPage } from "./admin-product-edit-page";

vi.mock("~/features/shop/api/http", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("~/features/shop/api/http")>();
  return {
    ...actual,
    isMockMode: () => true,
  };
});

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    className,
    onClick,
  }: {
    to: string;
    children: ReactNode;
    className?: string;
    onClick?: () => void;
  }) => (
    <a href={to} className={className} onClick={onClick}>
      {children}
    </a>
  ),
}));

describe("AdminProductEditPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    productStore.resetAdminProducts();
  });

  it("renders existing product details and performance metrics for editing", () => {
    render(<AdminProductEditPage productId={1} />);

    expect(
      screen.getByRole("heading", { name: "Edit Produk" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Nama Produk/i)).toHaveValue(
      "The Grand Monolith Peach & Ivory",
    );
    expect(screen.getByLabelText(/Kode SKU/i)).toHaveValue("DF-MONO-889");
    expect(
      screen.getByText("MODE PEMBARUAN KATALOG ATELIER"),
    ).toBeInTheDocument();
  });

  it("supports quick stock adjustment and saves updated product into the store", async () => {
    const onSuccess = vi.fn();
    render(<AdminProductEditPage productId={1} onSuccess={onSuccess} />);

    const nameInput = screen.getByLabelText(/Nama Produk/i);
    fireEvent.change(nameInput, {
      target: { value: "Buket Mawar Merah Deluxe Tasik" },
    });

    fireEvent.click(screen.getByRole("button", { name: "+5 Restock" }));
    expect(screen.getByLabelText(/Stok Saat Ini/i)).toHaveValue(19);

    fireEvent.click(screen.getByRole("button", { name: /Simpan Perubahan/i }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(onSuccess.mock.calls[0]?.[1]).toBe("update");

    const updated = productStore.getAdminProductById(1);
    expect(updated?.name).toBe("Buket Mawar Merah Deluxe Tasik");
    expect(updated?.stock).toBe(19);
  });

  it("shows alert and does not call onSuccess when update API fails", async () => {
    const onSuccess = vi.fn();
    vi.spyOn(productStore, "updateAdminProduct").mockRejectedValueOnce(
      new ApiError(422, "Validation failed", {
        errors: { sku: ["SKU sudah digunakan."] },
      }),
    );

    render(<AdminProductEditPage productId={1} onSuccess={onSuccess} />);

    fireEvent.click(screen.getByRole("button", { name: /Simpan Perubahan/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("SKU sudah digunakan.");
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("renders a not-found state when productId does not exist", () => {
    render(<AdminProductEditPage productId={9999} />);

    expect(
      screen.getByRole("heading", { name: "Produk Tidak Ditemukan" }),
    ).toBeInTheDocument();
  });

  it("sends imageUrl as null when clearing cover photo in edit mode", async () => {
    const updateSpy = vi.spyOn(productStore, "updateAdminProduct");
    const onSuccess = vi.fn();

    render(<AdminProductEditPage productId={1} onSuccess={onSuccess} />);

    fireEvent.click(screen.getByRole("button", { name: "Hapus foto utama" }));
    fireEvent.click(screen.getByRole("button", { name: /Simpan Perubahan/i }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(updateSpy).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ imageUrl: null }),
      null,
    );
  });

  it("keeps imageUrl empty when editing a product that has no image", () => {
    render(
      <AdminProductEditPage
        initialProduct={{
          id: 55,
          name: "Buket Tanpa Foto",
          sku: "DF-NOIMG-55",
          category: "Mawar",
          price: 120000,
          stock: 4,
          stockUnit: "Buket",
          minThreshold: 2,
          sales: 0,
          rating: 5,
          imageUrl: null,
          isPublished: true,
        }}
      />,
    );

    expect(
      screen.getByText("Belum ada foto utama dipilih"),
    ).toBeInTheDocument();
  });

  it("preserves an explicitly empty botanicalTags array instead of injecting defaults", () => {
    render(
      <AdminProductEditPage
        initialProduct={{
          id: 56,
          name: "Buket Tanpa Botani",
          sku: "DF-NOBOT-56",
          category: "Mawar",
          price: 120000,
          stock: 4,
          stockUnit: "Buket",
          minThreshold: 2,
          sales: 0,
          rating: 5,
          imageUrl: null,
          isPublished: true,
          botanicalTags: [],
        }}
      />,
    );

    expect(screen.queryByText("Premium Holland Rose")).not.toBeInTheDocument();
    expect(screen.queryByText("Baby Breath")).not.toBeInTheDocument();
  });
});
