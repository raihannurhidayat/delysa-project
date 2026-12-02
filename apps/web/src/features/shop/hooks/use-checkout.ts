"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { createWhatsappDraftOrder, cancelDraftOrder, markOrderWhatsappSent, type OrderResponse } from "~/features/shop/api/endpoints";
import { ApiError } from "~/features/shop/api/http";
import { orderQueries } from "~/features/shop/api/query-keys";
import { buildOrderRecord } from "~/features/shop/lib/order-record";
import { saveOrder } from "~/features/shop/lib/order-store";
import { buildOrderWhatsappMessageFromRecord } from "~/features/shop/lib/whatsapp-order-message";
import { buildWhatsAppUrl } from "~/features/shop/lib/store-contact";
import type { OrderRecord } from "~/features/shop/types";
import { useMiniCart } from "~/features/shop/hooks/use-mini-cart";
import {
  checkoutFormSchema,
  DEFAULT_CHECKOUT_FORM,
  type CheckoutFormData,
} from "~/features/shop/schemas/checkout-schema";
import {
  CHECKOUT_STEPS,
  isPaymentMethod,
  type CheckoutDraft,
  type CheckoutStep,
  type PaymentMethod,
} from "~/features/shop/types";
import {
  getGuestToken,
  setGuestToken,
} from "~/features/shop/lib/mini-cart-storage";

const DRAFT_KEY_PREFIX = "checkout_draft_";
const IDEMPOTENCY_KEY = "checkout_idempotency_key";

function hashIdempotencyPayload(payload: unknown): string {
  const json = JSON.stringify(payload);
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < json.length; i++) {
    const ch = json.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x01000193);
  }
  return `chk_${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}`;
}

function getDraftKey(guestToken: string): string {
  return `${DRAFT_KEY_PREFIX}${guestToken}`;
}

function loadDraft(guestToken: string): CheckoutDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(getDraftKey(guestToken));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CheckoutDraft>;
    return {
      step: parsed.step ?? "review",
      recipientName: parsed.recipientName ?? "",
      recipientPhone: parsed.recipientPhone ?? "",
      buyerPhoneSameAsRecipient: parsed.buyerPhoneSameAsRecipient ?? true,
      buyerPhone: parsed.buyerPhone ?? "",
      shippingAddress: parsed.shippingAddress ?? "",
      deliveryDate:
        typeof parsed.deliveryDate === "string" && parsed.deliveryDate
          ? parsed.deliveryDate
          : DEFAULT_CHECKOUT_FORM.deliveryDate,
      deliverySlot:
        typeof parsed.deliverySlot === "string" && parsed.deliverySlot
          ? parsed.deliverySlot
          : DEFAULT_CHECKOUT_FORM.deliverySlot,
      customNote: parsed.customNote ?? "",
      paymentMethod: isPaymentMethod(parsed.paymentMethod)
        ? parsed.paymentMethod
        : "",
      confirmed: parsed.confirmed ?? false,
      guestToken,
      updatedAt: parsed.updatedAt ?? Date.now(),
    };
  } catch {
    return null;
  }
}

function saveDraft(guestToken: string, draft: CheckoutDraft): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getDraftKey(guestToken), JSON.stringify(draft));
  } catch {
    // ignore quota
  }
}

function clearDraft(guestToken: string): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(getDraftKey(guestToken));
}

/** Ubah error mentah (termasuk 409 STOCK_INSUFFICIENT) jadi pesan ramah. */
function toFriendlyError(err: unknown): Error {
  const raw =
    err instanceof Error
      ? err.message
      : err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : String(err);
  if (raw.includes("STOCK_INSUFFICIENT")) {
    return new ApiError(
      409,
      "Stok tidak mencukupi, silakan perbarui keranjang",
    );
  }
  if (raw.includes("PRODUCT_NOT_FOUND")) {
    return new ApiError(
      422,
      raw.replace("PRODUCT_NOT_FOUND:", "").trim() ||
        "Salah satu produk di keranjang sudah tidak aktif atau tidak tersedia.",
    );
  }
  if (raw.includes("COUPON_ALREADY_USED")) {
    return new ApiError(
      422,
      raw.replace("COUPON_ALREADY_USED:", "").trim() ||
        "Kupon ini sudah pernah Anda gunakan sebelumnya.",
    );
  }
  return err instanceof Error ? err : new Error(raw);
}

export type SubmitOrderResult = {
  order: OrderResponse;
  paymentMethod: PaymentMethod | "";
  whatsappMessage: string;
  whatsappUrl: string;
};

export function useCheckout({ step }: { step: CheckoutStep }) {
  const {
    lines,
    totals,
    coupon,
    instructions,
    count,
    subtotal,
    updateQty,
    remove,
    applyCoupon,
    removeCoupon,
    clearCart,
  } = useMiniCart();
  const queryClient = useQueryClient();
  const guestToken = useMemo(() => getGuestToken() ?? crypto.randomUUID(), []);

  useEffect(() => {
    if (!getGuestToken()) {
      setGuestToken(guestToken);
    }
  }, [guestToken]);

  const form = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: DEFAULT_CHECKOUT_FORM,
    mode: "onChange",
  });
  const { watch, reset, setValue, getValues, trigger } = form;

  const [draft, setDraft] = useState<CheckoutDraft | null>(null);
  const restoredRef = useRef(false);

  // URL adalah sumber kebenaran langkah; selaraskan dengan nilai form.
  useEffect(() => {
    setValue("step", step, { shouldValidate: false, shouldDirty: false });
  }, [step, setValue]);

  // Pulihkan draft sekali di klien (hindari mismatch hidrasi SSR).
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    const restored = loadDraft(guestToken);
    if (!restored) return;
    reset({
      step,
      recipientName: restored.recipientName,
      recipientPhone: restored.recipientPhone,
      buyerPhoneSameAsRecipient: restored.buyerPhoneSameAsRecipient ?? true,
      buyerPhone: restored.buyerPhone ?? "",
      shippingAddress: restored.shippingAddress,
      deliveryDate: restored.deliveryDate,
      deliverySlot: restored.deliverySlot,
      customNote: restored.customNote,
      paymentMethod: restored.paymentMethod,
      confirmed: false,
    });
    setDraft(restored);
  }, [guestToken, reset, step]);

  // Simpan draft (debounce 300 ms) setiap form berubah.
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    const subscription = watch((value) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        const draftData: CheckoutDraft = {
          step,
          recipientName: value.recipientName ?? "",
          recipientPhone: value.recipientPhone ?? "",
          shippingAddress: value.shippingAddress ?? "",
          deliveryDate: value.deliveryDate ?? DEFAULT_CHECKOUT_FORM.deliveryDate,
          deliverySlot: value.deliverySlot ?? DEFAULT_CHECKOUT_FORM.deliverySlot,
          customNote: value.customNote ?? "",
          paymentMethod: value.paymentMethod ?? "",
          confirmed: value.confirmed ?? false,
          guestToken,
          updatedAt: Date.now(),
        };
        saveDraft(guestToken, draftData);
        setDraft(draftData);
      }, 300);
    });
    return () => {
      subscription.unsubscribe();
      clearTimeout(timeoutId);
    };
  }, [guestToken, step, watch]);

  /**
   * Validasi langkah saat ini sebelum maju. Navigasi tetap dilakukan
   * pemanggil (URL search param) — hook tidak menyimpan langkah lokal.
   */
  const goToStep = useCallback(
    async (nextStep: CheckoutStep): Promise<boolean> => {
      const currentIndex = CHECKOUT_STEPS.indexOf(step);
      const nextIndex = CHECKOUT_STEPS.indexOf(nextStep);
      if (nextIndex <= currentIndex) return true;

      const validation = checkoutFormSchema.safeParse({
        ...getValues(),
        step,
      });
      if (validation.success) return true;

      const fields =
        step === "alamat"
          ? ([
              "recipientName",
              "recipientPhone",
              "shippingAddress",
              "deliveryDate",
              "deliverySlot",
              "customNote",
            ] as const)
          : (["confirmed"] as const);
      await trigger([...fields]);
      return false;
    },
    [getValues, step, trigger],
  );

  const createOrderMutation = useMutation({
    mutationFn: (input: Parameters<typeof createWhatsappDraftOrder>[0]) =>
      createWhatsappDraftOrder(input),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: orderQueries.all });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: orderQueries.all });
    },
  });

  const submitOrder = useCallback(async (): Promise<SubmitOrderResult> => {
    if (step !== "ringkasan") {
      throw new Error("Pesanan hanya bisa dibuat dari langkah ringkasan");
    }
    if (!getValues("confirmed")) {
      throw new Error("Harap centang konfirmasi pesanan");
    }

    const formData = getValues();
    const items = lines.map((line) => ({
      slug: line.slug,
      name: line.name,
      price: line.price,
      qty: line.qty,
      sizeId: line.sizeId,
      variantPriceDelta:
        line.sizeId === "deluxe"
          ? 95000
          : line.sizeId === "medium"
            ? 45000
            : 0,
      variantLabel:
        [line.sizeLabel, line.wrapLabel].filter(Boolean).join(" / ") ||
        undefined,
    }));
    const idempotencyKey = hashIdempotencyPayload({
      recipientName: formData.recipientName,
      recipientPhone: formData.recipientPhone,
      buyerPhone:
        formData.buyerPhoneSameAsRecipient === false && formData.buyerPhone
          ? formData.buyerPhone
          : formData.recipientPhone,
      shippingAddress: formData.shippingAddress,
      deliveryDate: formData.deliveryDate,
      deliverySlot: formData.deliverySlot,
      customNote: formData.customNote || undefined,
      couponCode: coupon?.code ?? null,
      items,
    });

    let order: OrderResponse;
    try {
      order = await createOrderMutation.mutateAsync({
        recipientName: formData.recipientName,
        recipientPhone: formData.recipientPhone,
        buyerPhone:
          formData.buyerPhoneSameAsRecipient === false && formData.buyerPhone
            ? formData.buyerPhone
            : formData.recipientPhone,
        shippingAddress: formData.shippingAddress,
        deliveryDate: formData.deliveryDate,
        deliverySlot: formData.deliverySlot,
        customNote: formData.customNote || undefined,
        couponCode: coupon?.code,
        items,
        idempotencyKey,
      });
    } catch (err) {
      throw toFriendlyError(err);
    }

    let record: OrderRecord;
    try {
      record =
        order.items && order.totals && order.payment && order.timeline
          ? (order as OrderRecord)
          : buildOrderRecord({ order, form: formData, lines, totals });
      saveOrder(record);
    } catch {
      record = buildOrderRecord({
        order,
        form: formData,
        lines,
        totals,
      });
    }

    const whatsappMessage = buildOrderWhatsappMessageFromRecord(record);

    // Keranjang sengaja belum dikosongkan. Keranjang baru dibersihkan setelah
    // pelanggan menekan "Saya sudah kirim" di halaman konfirmasi WhatsApp.
    return {
      order,
      paymentMethod: formData.paymentMethod,
      whatsappMessage,
      whatsappUrl: buildWhatsAppUrl(whatsappMessage),
    };
  }, [
    coupon?.code,
    createOrderMutation,
    getValues,
    lines,
    step,
    totals,
  ]);

  /** Tandai pesan sudah terkirim ke WhatsApp, lalu kosongkan keranjang. */
  const confirmWhatsappSent = useCallback(
    async (orderCode: string): Promise<void> => {
      try {
        const updated = await markOrderWhatsappSent(orderCode);
        if (updated?.items && updated.totals) {
          saveOrder(updated as OrderRecord);
        }
      } catch {
        // Pesan tetap dianggap terkirim walau pencatatan server gagal.
      } finally {
        clearDraft(guestToken);
        clearCart();
        void queryClient.invalidateQueries({ queryKey: orderQueries.all });
      }
    },
    [clearCart, guestToken, queryClient],
  );

  /**
   * Batalkan draft saat pelanggan mengubah pesanan. Idempotency key dihapus
   * agar submit berikutnya membuat draft baru, bukan mengembalikan yang lama.
   */
  const cancelCurrentDraft = useCallback(
    async (orderCode: string): Promise<void> => {
      const formData = getValues();
      const buyerPhone =
        formData.buyerPhoneSameAsRecipient === false && formData.buyerPhone
          ? formData.buyerPhone
          : formData.recipientPhone;

      try {
        const updated = await cancelDraftOrder(
          orderCode,
          buyerPhone,
          "Pelanggan mengubah pesanan",
        );
        if (updated?.items && updated.totals) {
          saveOrder(updated as OrderRecord);
        }
      } catch (err) {
        throw toFriendlyError(err);
      } finally {
        clearDraft(guestToken);
        void queryClient.invalidateQueries({ queryKey: orderQueries.all });
      }
    },
    [getValues, guestToken, queryClient],
  );

  const error = useMemo(() => {
    return createOrderMutation.error
      ? toFriendlyError(createOrderMutation.error).message
      : null;
  }, [createOrderMutation.error]);

  return {
    form,
    step,
    goToStep,
    submitOrder,
    confirmWhatsappSent,
    cancelCurrentDraft,
    draft,
    isSubmitting: createOrderMutation.isPending,
    error,
    cartLines: lines,
    cartTotals: totals,
    cartCount: count,
    cartSubtotal: subtotal,
    coupon,
    instructions,
    updateQty,
    removeLine: remove,
    applyCoupon,
    removeCoupon,
  };
}
