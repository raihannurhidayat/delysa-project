import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ProductDetail } from "~/features/shop/types";
import { ProductTabs } from "./product-tabs";

const BASE_DETAIL: ProductDetail = {
  id: "1",
  slug: "buket-mawar-tes",
  name: "Buket Mawar Tes",
  price: 175000,
  image: "https://example.com/mawar.jpg",
  rating: 4.9,
  sold: 10,
  category: "Mawar",
  stock: 8,
  reviewCount: 5,
  gallery: ["https://example.com/mawar.jpg"],
  description: "Rangkaian bunga segar pilihan.",
  botanicalTags: ["Ecuadorian Roses", "White Hydrangea"],
  care: ["Ganti air setiap 2 hari."],
  specs: [
    { label: "Kategori", value: "Mawar" },
    {
      label: "Komposisi Botani",
      value: "Ecuadorian Roses, White Hydrangea",
    },
  ],
  shipping: ["Same-day Tasikmalaya."],
  sizes: [{ id: "standard", label: "Standard", priceDelta: 0 }],
  wraps: [{ id: "blush", label: "Blush Rose" }],
  ratingBreakdown: [{ stars: 5, pct: 100 }],
  reviews: [],
};

describe("ProductTabs botanicalTags", () => {
  it("renders botanical composition tags when provided", () => {
    render(<ProductTabs detail={BASE_DETAIL} />);

    expect(
      screen.getAllByText("Komposisi Botani & Bunga Segar").length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText("Ecuadorian Roses").length).toBeGreaterThan(0);
    expect(screen.getAllByText("White Hydrangea").length).toBeGreaterThan(0);
  });

  it("hides botanical composition section when botanicalTags is empty", () => {
    render(<ProductTabs detail={{ ...BASE_DETAIL, botanicalTags: [] }} />);

    expect(
      screen.queryByText("Komposisi Botani & Bunga Segar"),
    ).not.toBeInTheDocument();
  });
});
