import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { mergeProductCategories } from "~/features/admin/lib/products/product.types";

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
  useProducts: () => ({
    items: [
      {
        id: "99",
        slug: "luxury-bloom-box-ivory",
        name: "Luxury Bloom Box Ivory",
        price: 450000,
        image: "https://example.com/box.jpg",
        rating: 5,
        sold: 0,
        category: "Bloom Box",
        stock: 7,
      },
    ],
    total: 1,
    counts: {
      Wisuda: 4,
      Mawar: 5,
      "Bloom Box": 1,
    },
    isPending: false,
    isError: false,
  }),
}));

import CatalogPage from "./catalog-page";

describe("CatalogPage dynamic categories", () => {
  it("renders newly added admin categories from live counts in catalog filters", () => {
    render(<CatalogPage query={{ page: 1 }} />);

    expect(screen.getByText(/Bloom Box, 1 produk/i)).toBeInTheDocument();
    expect(screen.getByText(/Wisuda, 4 produk/i)).toBeInTheDocument();
  });

  it("merges storefront and atelier categories without case duplicates", () => {
    const merged = mergeProductCategories(["wisuda", "Custom Event", "Mawar"]);
    expect(merged).toContain("Wisuda");
    expect(merged).toContain("Bloom Box");
    expect(merged).toContain("Custom Event");
    expect(merged.filter((c) => c.toLowerCase() === "wisuda")).toHaveLength(1);
  });
});
