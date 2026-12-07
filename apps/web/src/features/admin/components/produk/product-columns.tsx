import { useState } from "react";
import { PencilIcon, StarIcon, Trash2Icon } from "lucide-react";
import {
  createColumnHelper,
  sortFn_alphanumeric,
  sortFn_basic,
} from "@tanstack/react-table";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import {
  getStockStatus,
  formatRupiah,
} from "../../lib/products/product-filters";
import {
  getProductPublicStatus,
  getProductRevenue,
  type AdminProduct,
  type ProductPublicStatus,
  type ProductStockStatus,
} from "../../lib/products/product.types";
import { productTableFeatures } from "../../lib/products/product-table-config";

const columnHelper = createColumnHelper<
  typeof productTableFeatures,
  AdminProduct
>();

const STOCK_BADGE: Record<
  ProductStockStatus,
  { label: string; className: string }
> = {
  aman: { label: "Tersedia", className: "bg-[#DCFCE7] text-[#166534]" },
  menipis: { label: "Menipis", className: "bg-[#FEF3C7] text-[#92400E]" },
  habis: { label: "Habis", className: "bg-[#FEE2E2] text-[#B91C1C]" },
};

export function ProductThumbnail({ product }: { product: AdminProduct }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (product.imageUrl && failedSrc !== product.imageUrl) {
    return (
      <img
        src={product.imageUrl}
        alt=""
        loading="lazy"
        onError={() => setFailedSrc(product.imageUrl ?? null)}
        className="size-9 shrink-0 rounded-lg object-cover"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F8] text-[11px] font-bold text-[#9D174D]"
    >
      {product.name.slice(0, 2).toUpperCase()}
    </span>
  );
}

export function StockBadge({ product }: { product: AdminProduct }) {
  const badge = STOCK_BADGE[getStockStatus(product)];

  return (
    <Badge className={`border-transparent ${badge.className}`}>
      {badge.label}
    </Badge>
  );
}

export function PublicStatusBadge({ status }: { status: ProductPublicStatus }) {
  const isLive = status === "live";

  return (
    <Badge
      className={
        isLive
          ? "border-transparent bg-[#DCFCE7] text-[#166534]"
          : "border-transparent bg-[#F3F4F6] text-[#6B7280]"
      }
    >
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${isLive ? "bg-[#16A34A]" : "bg-[#9CA3AF]"}`}
      />
      {isLive ? "Live" : "Private"}
    </Badge>
  );
}

export function createProductColumns({
  onEdit,
  onDelete,
}: {
  onEdit: (p: AdminProduct) => void;
  onDelete?: (p: AdminProduct) => void;
}) {
  return columnHelper.columns([
    columnHelper.display({
      id: "select",
      enableSorting: false,
      enableHiding: false,
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          indeterminate={
            table.getIsSomePageRowsSelected() &&
            !table.getIsAllPageRowsSelected()
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(value)}
          aria-label="Pilih semua produk di halaman ini"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(value)}
          aria-label={`Pilih ${row.original.name}`}
        />
      ),
    }),
    columnHelper.accessor("name", {
      id: "name",
      header: "Produk",
      enableHiding: false,
      sortFn: sortFn_alphanumeric,
      cell: ({ row }) => {
        const product = row.original;

        return (
          <div className="flex min-w-0 items-center gap-2.5">
            <ProductThumbnail product={product} />
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-2">
                <p className="max-w-[10rem] truncate text-xs font-bold text-[#1A1A1A] sm:max-w-[16rem] sm:text-sm">
                  {product.name}
                </p>
                <PublicStatusBadge status={getProductPublicStatus(product)} />
              </div>
              <p className="text-[10px] font-medium text-[#6B7280] sm:text-[11px]">
                SKU: {product.sku}
              </p>
            </div>
          </div>
        );
      },
    }),
    columnHelper.accessor("category", {
      header: "Kategori",
      sortFn: sortFn_alphanumeric,
      cell: (info) => (
        <span className="text-xs text-[#374151]">{info.getValue()}</span>
      ),
    }),
    columnHelper.accessor("price", {
      header: "Harga",
      sortFn: sortFn_basic,
      cell: (info) => (
        <span className="text-xs font-bold text-[#1A1A1A]">
          {formatRupiah(info.getValue())}
        </span>
      ),
    }),
    columnHelper.accessor("sales", {
      header: "Terjual",
      sortFn: sortFn_basic,
      cell: (info) => (
        <span className="text-xs font-medium text-[#374151]">
          {info.getValue()} pcs
        </span>
      ),
    }),
    columnHelper.accessor((row) => getProductRevenue(row), {
      id: "revenue",
      header: "Pendapatan",
      sortFn: sortFn_basic,
      cell: (info) => (
        <span className="text-xs font-medium text-[#374151]">
          {formatRupiah(info.getValue())}
        </span>
      ),
    }),
    columnHelper.accessor("stock", {
      header: "Stok",
      sortFn: sortFn_basic,
      cell: ({ row }) => (
        <span className="text-xs font-bold text-[#1A1A1A]">
          {row.original.stock} {row.original.stockUnit}
        </span>
      ),
    }),
    columnHelper.accessor((row) => getStockStatus(row), {
      id: "status",
      header: "Status",
      sortFn: sortFn_alphanumeric,
      cell: ({ row }) => <StockBadge product={row.original} />,
    }),
    columnHelper.accessor("rating", {
      header: "Rating",
      sortFn: sortFn_basic,
      cell: (info) => (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A1A1A]">
          <StarIcon
            size={13}
            aria-hidden="true"
            className="fill-[#F59E0B] text-[#F59E0B]"
          />
          {info.getValue().toFixed(1)}
        </span>
      ),
    }),
    columnHelper.accessor("minThreshold", {
      header: "Min. Stok",
      sortFn: sortFn_basic,
      cell: ({ row }) => (
        <span className="text-xs text-[#6B7280]">
          {row.original.minThreshold} {row.original.stockUnit}
        </span>
      ),
    }),
    columnHelper.accessor((row) => getProductPublicStatus(row), {
      id: "isPublished",
      header: "Status Publik",
      sortFn: sortFn_basic,
      cell: (info) => <PublicStatusBadge status={info.getValue()} />,
    }),
    columnHelper.display({
      id: "action",
      header: () => <span className="sr-only">Aksi</span>,
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onEdit(row.original)}
            aria-label={`Edit produk ${row.original.name}`}
            className="h-8 gap-1 rounded-lg px-2 text-xs font-semibold text-[#57534E] hover:bg-[#FDF2F8] hover:text-[#9D174D]"
          >
            <PencilIcon size={13} aria-hidden="true" />
            <span className="hidden sm:inline">Edit</span>
          </Button>
          {onDelete ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => onDelete(row.original)}
              aria-label={`Hapus produk ${row.original.name}`}
              className="size-8 rounded-lg text-[#57534E] hover:bg-red-50 hover:text-red-700"
            >
              <Trash2Icon size={14} aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      ),
    }),
  ]);
}
