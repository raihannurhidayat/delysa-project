import type { ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "~/features/shop/api/http";
import * as productStore from "../lib/products/product-store";
import { AdminProductCreatePage } from "./admin-product-create-page";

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

describe("AdminProductCreatePage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    productStore.resetAdminProducts();
  });

  it("renders all dedicated create product sections and Atelier guidelines", () => {
    render(<AdminProductCreatePage />);

    expect(
      screen.getByRole("heading", { name: "Tambah Produk Baru" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("FILOSOFI DREAMINEERING ATELIER"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Informasi Dasar & Klasifikasi/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Status & Konfigurasi/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Harga & Inventaris Stok Segar/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Deskripsi & Komposisi Botani/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Galeri Visual Etalase/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Panduan Fotografi Atelier/i }),
    ).toBeInTheDocument();
  });

  it("auto-generates slug and SKU when the product name changes", () => {
    render(<AdminProductCreatePage />);

    const nameInput = screen.getByLabelText(/Nama Produk/i);
    fireEvent.change(nameInput, {
      target: { value: "Buket Mawar Senja Tasik" },
    });

    const slugInput = screen.getByLabelText(/Slug URL Otomatis/i);
    expect(slugInput).toHaveValue("buket-mawar-senja-tasik");
  });

  it("adds and removes botanical specification tags", () => {
    render(<AdminProductCreatePage />);

    expect(screen.getByText("Ecuadorian Roses")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Hapus Ecuadorian Roses" }),
    );
    expect(screen.queryByText("Ecuadorian Roses")).not.toBeInTheDocument();

    const tagInput = screen.getByPlaceholderText("+ Ketik nama bunga & Enter");
    fireEvent.change(tagInput, { target: { value: "Peony Pink Blush" } });
    fireEvent.keyDown(tagInput, { key: "Enter" });

    expect(screen.getByText("Peony Pink Blush")).toBeInTheDocument();
  });

  it("saves the new product as published or draft into the store", async () => {
    const onSuccess = vi.fn();
    render(<AdminProductCreatePage onSuccess={onSuccess} />);

    fireEvent.click(
      screen.getByRole("button", { name: /Simpan Produk \(Tayangkan\)/i }),
    );

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(onSuccess.mock.calls[0]?.[1]).toBe("publish");
    expect(productStore.getAdminProducts()[0]?.name).toBe(
      "The Grand Monolith Peach & Ivory",
    );
    expect(productStore.getAdminProducts()[0]?.stockUnit).toBe("Box");
    expect(productStore.getAdminProducts()[0]?.isPublished).toBe(true);

    fireEvent.click(
      screen.getByRole("button", { name: /Simpan sebagai Draft/i }),
    );
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(2));
    expect(onSuccess.mock.calls[1]?.[1]).toBe("draft");
    expect(productStore.getAdminProducts()[0]?.isPublished).toBe(false);
  });

  it("shows server error banner and does not call onSuccess when API fails", async () => {
    const onSuccess = vi.fn();
    vi.spyOn(productStore, "addAdminProduct").mockRejectedValueOnce(
      new ApiError(422, "Validation failed", {
        errors: { sku: ["Kode SKU sudah digunakan produk lain."] },
      }),
    );

    render(<AdminProductCreatePage onSuccess={onSuccess} />);

    fireEvent.click(
      screen.getByRole("button", { name: /Simpan Produk \(Tayangkan\)/i }),
    );

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Kode SKU sudah digunakan produk lain.");
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("disables submit buttons while request is in-flight to prevent double submit", async () => {
    let resolveSave!: (
      value: ReturnType<typeof productStore.getAdminProducts>[number],
    ) => void;
    const addSpy = vi.spyOn(productStore, "addAdminProduct").mockReturnValue(
      new Promise((resolve) => {
        resolveSave = resolve;
      }),
    );
    const onSuccess = vi.fn();

    render(<AdminProductCreatePage onSuccess={onSuccess} />);

    const submitBtn = screen.getByRole("button", {
      name: /Simpan Produk \(Tayangkan\)/i,
    });
    fireEvent.click(submitBtn);
    fireEvent.click(submitBtn);

    expect(addSpy).toHaveBeenCalledTimes(1);
    expect(submitBtn).toBeDisabled();
    expect(submitBtn).toHaveTextContent("Menyimpan...");

    resolveSave({
      id: 99,
      name: "The Grand Monolith Peach & Ivory",
      sku: "DF-BOX-GRD",
      slug: "the-grand-monolith-peach-ivory",
      category: "Bloom Box",
      price: 500000,
      stock: 14,
      stockUnit: "Buket",
      minThreshold: 5,
      sales: 0,
      rating: 5,
      isPublished: true,
    });

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
  });

  it("supports drag-and-drop image upload and rejects unsupported formats", async () => {
    const addSpy = vi.spyOn(productStore, "addAdminProduct");
    const onSuccess = vi.fn();

    render(<AdminProductCreatePage onSuccess={onSuccess} />);

    const dropzone = screen.getByRole("button", {
      name: /Unggah foto produk dari komputer/i,
    });

    // Reject GIF file on drop
    const gifFile = new File(["gif"], "anim.gif", { type: "image/gif" });
    fireEvent.drop(dropzone, { dataTransfer: { files: [gifFile] } });
    expect(screen.getByRole("alert")).toHaveTextContent(/JPG, PNG, atau WEBP/i);

    // Accept valid PNG file on drop
    const pngFile = new File(["pngbytes"], "bouquet.png", {
      type: "image/png",
    });
    fireEvent.drop(dropzone, { dataTransfer: { files: [pngFile] } });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("bouquet.png")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Simpan Produk \(Tayangkan\)/i }),
    );
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(addSpy).toHaveBeenCalledWith(
      expect.objectContaining({ imageUrl: undefined }),
      pngFile,
    );
  });

  it("clears selected imageFile when switching to Input URL", async () => {
    const addSpy = vi.spyOn(productStore, "addAdminProduct");
    const onSuccess = vi.fn();

    render(<AdminProductCreatePage onSuccess={onSuccess} />);

    const dropzone = screen.getByRole("button", {
      name: /Unggah foto produk dari komputer/i,
    });
    const pngFile = new File(["pngbytes"], "old.png", { type: "image/png" });
    fireEvent.drop(dropzone, { dataTransfer: { files: [pngFile] } });
    expect(screen.getByText("old.png")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Input URL" }));
    const urlInput = screen.getByLabelText(/URL Foto Cover/i);
    expect(urlInput).toHaveValue("");

    const externalUrl = "https://cdn.example.com/new-rose.jpg";
    fireEvent.change(urlInput, { target: { value: externalUrl } });

    fireEvent.click(
      screen.getByRole("button", { name: /Simpan Produk \(Tayangkan\)/i }),
    );
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(addSpy).toHaveBeenCalledWith(
      expect.objectContaining({ imageUrl: externalUrl }),
      null,
    );
  });

  it("wraps highlighted description text when clicking format toolbar buttons", () => {
    render(<AdminProductCreatePage />);

    const textarea = screen.getByLabelText(
      /Deskripsi Rangkaian/i,
    ) as HTMLTextAreaElement;
    fireEvent.change(textarea, {
      target: { value: "Buket mawar segar" },
    });
    textarea.setSelectionRange(6, 11);

    fireEvent.click(screen.getByRole("button", { name: "Format tebal" }));
    expect(textarea).toHaveValue("Buket **mawar** segar");
  });

  it("preserves trailing hyphens and spaces while editing slug manually and trims on blur", () => {
    render(<AdminProductCreatePage />);

    fireEvent.click(
      screen.getByRole("button", { name: "Ubah mode edit slug" }),
    );
    const slugInput = screen.getByLabelText(/Slug URL Otomatis/i);

    fireEvent.change(slugInput, { target: { value: "buket " } });
    expect(slugInput).toHaveValue("buket-");

    fireEvent.change(slugInput, { target: { value: "buket-mawar-" } });
    expect(slugInput).toHaveValue("buket-mawar-");

    fireEvent.blur(slugInput);
    expect(slugInput).toHaveValue("buket-mawar");
  });
});
