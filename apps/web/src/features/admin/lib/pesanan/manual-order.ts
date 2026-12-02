import { z } from "zod";
import type { OrderRecord } from "~/features/shop/types";
import { computeCartTotals } from "~/features/shop/lib/cart-totals";
import { getPaymentMethod } from "~/features/shop/lib/payment-methods";
import { todayISO } from "~/features/shop/lib/delivery-schedule";
import type { MiniCartLine } from "~/features/shop/types";

/** Kode order manual: `DLF-YYYYMMDD-XXXXXXXX` — contoh kontrak: `DLF-20261019-ABCD1234`. */
export function generateManualOrderCode(now: Date): string {
  const stamp = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(now)
    .replace(/-/g, "");
  const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let suffix = "";
  for (let index = 0; index < 8; index += 1) {
    suffix += CHARS[Math.floor(Math.random() * CHARS.length)];
  }

  return `DLF-${stamp}-${suffix}`;
}

export const MANUAL_ORDER_ITEM_SCHEMA = z.object({
  slug: z.string().max(160).trim().optional().default(""),
  name: z.string().min(2, "Nama produk minimal 2 karakter").max(180).trim(),
  qty: z.coerce
    .number()
    .int("Jumlah harus angka bulat")
    .min(1, "Jumlah minimal 1")
    .max(99, "Jumlah maksimal 99"),
  price: z.coerce
    .number()
    .int("Harga harus angka bulat")
    .min(1, "Harga wajib diisi"),
});

export type ManualOrderItemValues = z.output<typeof MANUAL_ORDER_ITEM_SCHEMA>;

export const MANUAL_ORDER_FORM_SCHEMA = z.object({
  items: z
    .array(MANUAL_ORDER_ITEM_SCHEMA)
    .min(1, "Tambahkan minimal 1 item")
    .max(50, "Maksimal 50 item"),
  recipientName: z
    .string()
    .min(2, "Nama penerima minimal 2 karakter")
    .max(100)
    .trim(),
  recipientPhone: z
    .string()
    .min(9, "Nomor telepon minimal 9 digit")
    .max(20)
    .trim(),
  shippingAddress: z
    .string()
    .min(10, "Alamat minimal 10 karakter")
    .max(500)
    .trim(),
  customNote: z.string().max(500, "Catatan maksimal 500 karakter").optional(),
});

export type ManualOrderFormValues = z.output<typeof MANUAL_ORDER_FORM_SCHEMA>;

/** Enum slug sederhana: huruf diturunkan ke mesin, spasi menjadi - z. */
function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-");
}

/** Merakit `OrderRecord` pesanan manual multi-item, Bank BCA, status menunggu pembayaran. */
export function createManualOrderRecord(
  values: ManualOrderFormValues,
  code: string,
  now: Date = new Date(),
): OrderRecord {
  const createdAt = now.toISOString();
  const lines: MiniCartLine[] = values.items.map((item) => ({
    slug: item.slug?.trim() || slugify(item.name) || "item-manual",
    name: item.name,
    image: "",
    sizeId: "",
    sizeLabel: "",
    wrapId: "",
    price: item.price,
    qty: item.qty,
    kind: "product",
  }));
  const method = getPaymentMethod("manual_transfer_bca");

  if (!method) {
    throw new Error("Metode pembayaran manual BCA tidak ditemukan");
  }

  return {
    id: Date.now(),
    code: code.toUpperCase(),
    status: "pending_payment",
    source: "manual",
    stockDeducted: true,
    couponRedeemed: false,
    createdAt,
    updatedAt: createdAt,
    paymentDeadline: new Date(now.getTime() + 86_400_000).toISOString(),
    deliveryDate: todayISO(now),
    deliverySlot: null,
    recipientName: values.recipientName,
    recipientPhone: values.recipientPhone,
    shippingAddress: values.shippingAddress,
    customNote: values.customNote || undefined,
    items: lines,
    totals: computeCartTotals(lines, null),
    payment: {
      methodId: method.id,
      label: method.label,
      description: method.description,
      bank: method.bank ? { ...method.bank } : undefined,
      steps: [...method.steps],
    },
    timeline: [
      {
        status: "pending_payment",
        at: createdAt,
        note: "Pesanan dibuat oleh admin",
      },
    ],
  };
}
