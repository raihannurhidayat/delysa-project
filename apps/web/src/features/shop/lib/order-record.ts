import type { OrderRecord, MiniCartLine } from "~/features/shop/types";
import type { CartTotals } from "~/features/shop/lib/cart-totals";
import { getPaymentMethod } from "~/features/shop/lib/payment-methods";
import type { OrderResponse } from "~/features/shop/api/endpoints";
import type { CheckoutFormData } from "~/features/shop/types";

export function buildOrderRecord({
  order,
  form,
  lines,
  totals,
  now = new Date(),
}: {
  order: OrderResponse;
  form: CheckoutFormData;
  lines: MiniCartLine[];
  totals: CartTotals;
  now?: Date;
}): OrderRecord {
  const createdAt = now.toISOString();
  const method = getPaymentMethod(form.paymentMethod);
  const isDraft = order.status === "pending_confirmation";

  return {
    id: order.id,
    code: order.code,
    status: order.status,
    source: order.source ?? (isDraft ? "web_whatsapp" : "web"),
    stockDeducted: order.stockDeducted ?? !isDraft,
    couponRedeemed: order.couponRedeemed ?? !isDraft,
    createdAt,
    updatedAt: createdAt,
    paymentDeadline:
      order.paymentDeadline !== undefined
        ? order.paymentDeadline
        : isDraft
          ? null
          : new Date(now.getTime() + 86_400_000).toISOString(),
    confirmationDeadline:
      order.confirmationDeadline !== undefined
        ? order.confirmationDeadline
        : isDraft
          ? new Date(now.getTime() + 86_400_000).toISOString()
          : null,
    whatsappSentAt: order.whatsappSentAt ?? null,
    recipientName: form.recipientName,
    recipientPhone: form.recipientPhone,
    buyerPhone: form.buyerPhone || form.recipientPhone,
    shippingAddress: form.shippingAddress,
    deliveryDate: form.deliveryDate,
    deliverySlot: form.deliverySlot,
    customNote: form.customNote || undefined,
    items: lines.map((line) => ({ ...line })),
    totals: { ...totals },
    payment: {
      methodId: method?.id ?? "",
      label: isDraft
        ? "Menunggu konfirmasi admin"
        : (method?.label ?? "Metode pembayaran belum tercatat"),
      description: isDraft
        ? "Instruksi pembayaran dikirim admin melalui WhatsApp setelah pesanan dikonfirmasi."
        : (method?.description ?? ""),
      bank: isDraft ? undefined : method?.bank ? { ...method.bank } : undefined,
      steps: isDraft ? [] : method?.steps ? [...method.steps] : [],
    },
    timeline: [
      {
        status: order.status,
        at: createdAt,
        note:
          order.status === "pending_confirmation"
            ? "Draft pesanan dibuat dari checkout WhatsApp"
            : "Pesanan dibuat",
      },
    ],
  };
}
