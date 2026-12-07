import { SlidersHorizontal } from "lucide-react";
import { CATALOG_PRICE_PRESETS } from "~/features/shop/data/catalog";
import type { CatalogQuery } from "~/features/shop/types";
import { cn } from "~/lib/utils";

/**
 * Sidebar faset katalog: kategori (checkbox, single-select),
 * rentang harga (preset radio). Faset adalah form:
 * fieldset + legend, count di dalam label, opsi zero-count memakai
 * aria-disabled (tetap fokusable).
 */
export function CatalogFilters({
  query,
  categories,
  counts,
  onCategory,
  onApplyPrice,
  onReset,
}: {
  query: CatalogQuery;
  categories: string[];
  counts: Record<string, number>;
  onCategory: (value: string | undefined) => void;
  onApplyPrice: (min?: number, max?: number) => void;
  onReset: () => void;
}) {
  return (
    <aside
      aria-label="Filter produk"
      className="rounded-xl border border-[#EAE2DE] bg-white p-4"
    >
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-sm font-bold text-[#1C1917]">
          <SlidersHorizontal size={14} aria-hidden="true" />
          Filter Produk
        </p>
        <button
          type="button"
          onClick={onReset}
          className="text-[11px] font-semibold text-[#BE185D] underline-offset-4 hover:text-[#9D174D] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BE185D]"
        >
          Hapus filter
        </button>
      </div>

      <fieldset className="mt-4">
        <legend className="text-[11px] font-bold tracking-wide text-[#1C1917] uppercase">
          Kategori rangkaian
        </legend>
        <div className="mt-2 flex flex-col gap-1.5">
          {categories.map((category) => {
            const count = counts[category] ?? 0;
            const checked =
              query.category?.toLowerCase() === category.toLowerCase();
            return (
              <label
                key={category}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 text-[13px] text-[#1C1917] hover:bg-[#FAF7F5]",
                  "focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-[#BE185D]",
                  count === 0 && !checked && "text-[#78716C]",
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  aria-disabled={count === 0 && !checked}
                  onChange={() => onCategory(checked ? undefined : category)}
                  className="size-4 shrink-0 accent-[#BE185D]"
                />
                <span className="flex-1">
                  {category}, {count} produk
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="mt-4 border-t border-[#F3ECE8] pt-4">
        <legend className="text-[11px] font-bold tracking-wide text-[#1C1917] uppercase">
          Rentang harga
        </legend>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {CATALOG_PRICE_PRESETS.map((preset) => {
            const active =
              (query.minPrice ?? null) === (preset.min ?? null) &&
              (query.maxPrice ?? null) === (preset.max ?? null);
            return (
              <label
                key={preset.label}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-2 py-1.5 text-center text-[11px] leading-tight font-medium text-balance transition-colors",
                  active
                    ? "border-[#BE185D] bg-[#BE185D] text-white"
                    : "border-[#EAE2DE] bg-white text-[#1C1917] hover:border-[#FBCFE8] hover:bg-[#FDF2F8]",
                  "focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-[#BE185D]",
                )}
              >
                <input
                  type="radio"
                  name="catalog-price-preset"
                  checked={active}
                  onChange={() => onApplyPrice(preset.min, preset.max)}
                  className="sr-only"
                />
                {preset.label}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-4 rounded-xl border border-[#FBCFE8] bg-[#FDF2F8]/60 p-3 text-[11px] leading-relaxed text-[#57534E]">
        <p className="font-bold text-[#9D174D]">Jaminan Delysa Florist</p>
        <p className="mt-0.5">
          Buket difoto dan dikirim via WhatsApp pemesan sebelum dikirim oleh
          kurir internal Tasikmalaya.
        </p>
      </div>
    </aside>
  );
}
