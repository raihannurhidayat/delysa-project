import { formatIDR } from "~/features/shop/lib/format";
import { formatDeliveryDate } from "~/features/shop/lib/delivery-schedule";
import type { CartTotals } from "~/features/shop/lib/cart-totals";
import type { OrderRecord, MiniCartLine } from "~/features/shop/types";

type MessageItem = Pick<
  MiniCartLine,
  "name" | "price" | "qty" | "sizeLabel" | "wrapLabel"
>;

export type OrderWhatsappMessageInput = {
  code: string;
  recipientName: string;
  recipientPhone: string;
  buyerPhone?: string | null;
  shippingAddress: string;
  deliveryDate?: string | null;
  deliverySlot?: string | null;
  customNote?: string | null;
  couponCode?: string | null;
  items: MessageItem[];
  totals: Pick<
    CartTotals,
    "subtotal" | "shipping" | "couponDiscount" | "grandTotal" | "freeShipping"
  >;
};

export function buildOrderWhatsappMessage(
  input: OrderWhatsappMessageInput,
): string {
  const sellerPhone = input.buyerPhone ?? input.recipientPhone;
  const itemLines = input.items.map((item, index) => {
    const variant = [item.sizeLabel, item.wrapLabel]
      .filter((part) => Boolean(part && part.trim()))
      .join(" / ");
    const label = variant ? `${item.name} — ${variant}` : item.name;
    return `${index + 1}. ${label} (${item.qty}×) = ${formatIDR(
      item.price * item.qty,
    )}`;
  });

  const lines = [
    "Halo Delysa Florist,",
    "Saya sudah checkout dan ingin mengonfirmasi pesanan berikut:",
    "",
    `*Kode Pesanan:* ${input.code}`,
    `*Nama Pemesan:* ${input.recipientName}`,
    `*No. WhatsApp:* ${sellerPhone}`,
    `*Penerima:* ${input.recipientName} (${input.recipientPhone})`,
    `*Alamat:* ${input.shippingAddress}`,
    `*Jadwal Kirim:* ${formatDeliveryDate(input.deliveryDate)}${
      input.deliverySlot ? ` · ${input.deliverySlot}` : ""
    }`,
  ];

  if (input.customNote?.trim()) {
    lines.push(`*Catatan:* ${input.customNote.trim()}`);
  }

  lines.push("", "*Rincian Pesanan:*", ...itemLines, "");
  lines.push(`Subtotal: ${formatIDR(input.totals.subtotal)}`);
  lines.push(
    `Ongkir: ${input.totals.freeShipping ? "GRATIS" : formatIDR(input.totals.shipping)}`,
  );
  if (input.totals.couponDiscount > 0) {
    const couponLabel = input.couponCode ? ` (${input.couponCode})` : "";
    lines.push(
      `Diskon${couponLabel}: -${formatIDR(input.totals.couponDiscount)}`,
    );
  }
  lines.push(`*Estimasi Total: ${formatIDR(input.totals.grandTotal)}*`);
  lines.push(
    "",
    "Mohon konfirmasi ketersediaan stok dan total akhir pembayaran. Terima kasih.",
  );

  return lines.join("\n");
}

export function buildOrderWhatsappMessageFromRecord(
  order: OrderRecord,
): string {
  return buildOrderWhatsappMessage({
    code: order.code,
    recipientName: order.recipientName,
    recipientPhone: order.recipientPhone,
    buyerPhone: order.buyerPhone,
    shippingAddress: order.shippingAddress,
    deliveryDate: order.deliveryDate,
    deliverySlot: order.deliverySlot,
    customNote: order.customNote,
    couponCode: order.totals.couponCode,
    items: order.items,
    totals: order.totals,
  });
}
