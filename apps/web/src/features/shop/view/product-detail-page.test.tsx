import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ProductDetail } from "~/features/shop/types";

const queryMocks = vi.hoisted(() => ({
  productDetail: null as ProductDetail | null,
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    className,
  }: {
    to: string;
    children: ReactNode;
    className?: string;
  }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
  useNavigate: () => vi.fn(),
}));

vi.mock("~/features/shop/hooks/use-shop-queries", () => ({
  useProductDetail: () => ({
    data: queryMocks.productDetail,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useCategoryProducts: () => ({ data: [], isPending: false }),
  useProducts: () => ({ items: [], isPending: false }),
}));

vi.mock("~/features/shop/hooks/use-mini-cart", () => ({
  useMiniCart: () => ({
    lines: [],
    subtotal: 0,
    isOpen: false,
    setOpen: vi.fn(),
    add: vi.fn(),
    wishlist: false,
    setWishlist: vi.fn(),
  }),
}));

import ProductDetailPage from "./product-detail-page";

const BASE_PRODUCT: ProductDetail = {
  id: "1",
  slug: "buket-uji-kustom",
  name: "Buket Uji Kustom",
  price: 150000,
  image: "https://example.com/foto.jpg",
  rating: 5,
  sold: 10,
  category: "Mawar",
  stock: 5,
  reviewCount: 2,
  gallery: ["https://example.com/foto.jpg"],
  description: "Buket segar pilihan.",
  care: ["Ganti air berkala."],
  specs: [{ label: "Kategori", value: "Mawar" }],
  shipping: ["Same-day Tasikmalaya."],
  sizes: [{ id: "standard", label: "Standard", priceDelta: 0 }],
  wraps: [
    { id: "blush", label: "Blush Rose" },
    { id: "ivory", label: "Ivory Cream" },
  ],
  ratingBreakdown: [{ stars: 5, pct: 100 }],
  reviews: [],
  isCustomizable: true,
};

describe("ProductDetailPage isCustomizable behavior", () => {
  beforeEach(() => {
    queryMocks.productDetail = BASE_PRODUCT;
  });

  it("shows wrapping selector and gift note field when isCustomizable is true", () => {
    render(<ProductDetailPage slug="buket-uji-kustom" />);

    expect(screen.getByText(/Pilihan Kertas Wrapping:/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/Teks Kartu Ucapan & Pesan Khusus/i),
    ).toBeInTheDocument();
  });

  it("hides wrapping selector and gift note field when isCustomizable is false", () => {
    queryMocks.productDetail = {
      ...BASE_PRODUCT,
      isCustomizable: false,
      wraps: [{ id: "standard", label: "Standard" }],
    };

    render(<ProductDetailPage slug="buket-uji-kustom" />);

    expect(
      screen.queryByText(/Pilihan Kertas Wrapping:/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(/Teks Kartu Ucapan & Pesan Khusus/i),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/tidak menerima kustomisasi kertas wrapping/i),
    ).toBeInTheDocument();
  });

  it("uses custom minThreshold and stockUnit for low-stock and available messages", () => {
    queryMocks.productDetail = {
      ...BASE_PRODUCT,
      stock: 8,
      minThreshold: 10,
      stockUnit: "Pot",
    };

    const { rerender } = render(<ProductDetailPage slug="buket-uji-kustom" />);
    expect(
      screen.getByText(/Stok Terbatas: Sisa 8 pot hari ini/i),
    ).toBeInTheDocument();

    queryMocks.productDetail = {
      ...BASE_PRODUCT,
      stock: 4,
      minThreshold: 2,
      stockUnit: "Box",
    };
    rerender(<ProductDetailPage slug="buket-uji-kustom" />);
    expect(
      screen.getByText(/Stok Tersedia: 4 box siap dirangkai hari ini/i),
    ).toBeInTheDocument();
  });
});
