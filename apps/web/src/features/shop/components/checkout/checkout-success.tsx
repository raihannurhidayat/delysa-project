"use client";

import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  Loader2,
  MessageCircle,
  Package,
  Pencil,
  ShoppingBag,
  Trash2,
} from "lucide-react";

import { Button, buttonVariants } from "~/components/ui/button";
import { toast } from "~/components/ui/toast";
import { formatIDR } from "~/features/shop/lib/format";
import { OrderStatusBadge } from "~/features/shop/components/orders/order-status-badge";
import type { OrderResponse } from "~/features/shop/api/endpoints";
import {
  buildWhatsAppUrl,
  getWhatsAppDisplay,
} from "~/features/shop/lib/store-contact";

interface CheckoutSuccessProps {
  order: OrderResponse;
  whatsappMessage: string;
  whatsappUrl: string;
  onConfirmSent: () => Promise<void>;
  onEditOrder: () => Promise<void>;
  onCancelDraft: () => Promise<void>;
}

type BusyAction = "sent" | "edit" | "cancel" | null;

export function CheckoutSuccess({
  order,
  whatsappMessage,
  whatsappUrl,
  onConfirmSent,
  onEditOrder,
  onCancelDraft,
}: CheckoutSuccessProps) {
  const [sent, setSent] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [busy, setBusy] = useState<BusyAction>(null);

  const copyMessage = async () => {
    try {
      if (!navigator.clipboard) {
        throw new Error("Clipboard API tidak tersedia");
      }
      await navigator.clipboard.writeText(whatsappMessage);
      toast.add({ title: "Pesan WhatsApp disalin", type: "success" });
    } catch {
      toast.add({
        title: "Gagal menyalin pesan",
        description: "Salin pesan secara manual dari pratinjau di bawah.",
        type: "error",
      });
    }
  };

  const handleConfirmSent = async () => {
    setBusy("sent");
    try {
      await onConfirmSent();
      setSent(true);
      toast.add({
        title: "Pesanan terkirim",
        description: "Keranjang sudah dikosongkan.",
        type: "success",
      });
    } catch (err) {
      toast.add({
        title: "Gagal menandai pesanan",
        description:
          err instanceof Error ? err.message : "Coba lagi beberapa saat.",
        type: "error",
      });
    } finally {
      setBusy(null);
    }
  };

  const handleEdit = async () => {
    setBusy("edit");
    try {
      await onEditOrder();
    } catch (err) {
      toast.add({
        title: "Gagal mengubah pesanan",
        description:
          err instanceof Error ? err.message : "Coba lagi beberapa saat.",
        type: "error",
      });
      setBusy(null);
    }
  };

  const handleCancel = async () => {
    if (
      !window.confirm(
        "Batalkan draft pesanan ini? Kamu bisa checkout ulang kapan saja.",
      )
    ) {
      return;
    }
    setBusy("cancel");
    try {
      await onCancelDraft();
      setCancelled(true);
      toast.add({ title: "Draft pesanan dibatalkan", type: "success" });
    } catch (err) {
      toast.add({
        title: "Gagal membatalkan draft",
        description:
          err instanceof Error ? err.message : "Coba lagi beberapa saat.",
        type: "error",
      });
    } finally {
      setBusy(null);
    }
  };

  const isBusy = busy !== null;

  if (cancelled) {
    return (
      <section
        aria-labelledby="checkout-cancelled-heading"
        className="mx-auto w-full max-w-3xl"
      >
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 text-center shadow-[0_16px_48px_-32px_rgba(17,24,39,0.28)] sm:p-8">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#FDF2F8] text-[#BE185D] ring-1 ring-[#FBCFE8]">
            <Trash2 size={22} aria-hidden="true" />
          </span>
          <h1
            id="checkout-cancelled-heading"
            className="mt-3 text-lg font-extrabold tracking-tight text-[#1A1A1A] sm:text-xl"
          >
            Draft pesanan dibatalkan
          </h1>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[#6B7280]">
            Draft {order.code} sudah dibatalkan dan tidak mengurangi stok.
            Keranjangmu masih tersimpan bila ingin checkout ulang.
          </p>
          <div className="mx-auto mt-5 flex max-w-sm flex-col gap-2">
            <Link
              to="/keranjang"
              className={buttonVariants({
                className:
                  "h-10 rounded-full bg-[#BE185D] font-semibold text-white hover:bg-[#9D174D]",
              })}
            >
              <ShoppingBag size={16} aria-hidden="true" className="mr-1.5" />
              Kembali ke Keranjang
            </Link>
            <Link
              to="/katalog"
              className={buttonVariants({
                variant: "outline",
                className:
                  "h-10 rounded-full border-[#E5E7EB] bg-white font-semibold text-[#1A1A1A] hover:bg-[#F7F7F8]",
              })}
            >
              Jelajahi Katalog
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="checkout-success-heading"
      data-testid="checkout-success"
      className="mx-auto w-full max-w-3xl"
    >
      <div
        data-testid="checkout-success-card"
        className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white text-[#1A1A1A] shadow-[0_16px_48px_-32px_rgba(17,24,39,0.28)]"
      >
        <div className="h-1 bg-[#BE185D]" />
        <div className="p-4 sm:p-6">
          <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#FDF2F8] text-[#BE185D] ring-1 ring-[#FBCFE8]">
                {sent ? (
                  <CheckCircle2 size={22} aria-hidden="true" />
                ) : (
                  <MessageCircle size={22} aria-hidden="true" />
                )}
              </span>
              <div>
                <h1
                  id="checkout-success-heading"
                  className="text-lg font-extrabold tracking-tight sm:text-xl"
                >
                  {sent
                    ? "Pesanan Terkirim ke WhatsApp"
                    : "Satu Langkah Lagi ke WhatsApp"}
                </h1>
                <p className="mt-0.5 max-w-md text-xs leading-relaxed text-[#6B7280] sm:text-[13px]">
                  {sent
                    ? "Admin akan meninjau rincian pesanan dan mengirim konfirmasi stok, jadwal, serta pembayaran melalui WhatsApp."
                    : "Draft pesanan sudah dibuat tanpa memotong stok. Buka WhatsApp admin, kirim pesan otomatis, lalu tunggu konfirmasi."}
                </p>
              </div>
            </div>

            <OrderStatusBadge
              status={order.status}
              data-testid="order-status"
              className="px-2 py-0.5 text-[10px] sm:mt-0.5"
            />
          </header>

          <div
            data-testid="checkout-success-body"
            className="mt-5 flex flex-col gap-3.5"
          >
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 sm:p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-medium text-[#6B7280] sm:text-[11px]">
                    Kode Pesanan
                  </p>
                  <p
                    data-testid="order-code"
                    className="mt-0.5 break-all font-mono text-sm font-bold tracking-wide text-[#1A1A1A] sm:text-base"
                  >
                    {order.code}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Salin kode pesanan"
                  onClick={() => {
                    void navigator.clipboard
                      ?.writeText(order.code)
                      .then(() =>
                        toast.add({
                          title: "Kode pesanan disalin",
                          type: "success",
                        }),
                      )
                      .catch(() =>
                        toast.add({
                          title: "Gagal menyalin kode pesanan",
                          type: "error",
                        }),
                      );
                  }}
                  className="shrink-0 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#1A1A1A]"
                >
                  <Copy size={14} aria-hidden="true" />
                </Button>
              </div>

              <div className="mt-3 flex items-end justify-between gap-3 border-t border-[#E5E7EB] pt-3">
                <div>
                  <p className="text-[10px] font-medium text-[#6B7280] sm:text-[11px]">
                    Total Estimasi
                  </p>
                  <p className="mt-0.5 text-xl font-extrabold tracking-tight text-[#1A1A1A] sm:text-2xl">
                    {formatIDR(order.total)}
                  </p>
                </div>
                <p className="max-w-[190px] text-right text-[10px] leading-relaxed text-[#6B7280] sm:text-[11px]">
                  Total akhir dikonfirmasi admin setelah cek stok & ongkir.
                </p>
              </div>
            </div>

            <ol className="space-y-2 rounded-xl border border-[#E5E7EB] bg-white p-3.5 sm:p-4">
              {[
                "Buka WhatsApp admin lewat tombol di bawah.",
                "Pesan rincian pesanan sudah terisi otomatis — cukup kirim.",
                "Tunggu admin mengonfirmasi stok, jadwal, dan pembayaran.",
              ].map((text, index) => (
                <li
                  key={text}
                  className="flex gap-2.5 text-[11px] leading-relaxed text-[#57534E] sm:text-xs"
                >
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#FDF2F8] text-[10px] font-bold text-[#9D174D]">
                    {index + 1}
                  </span>
                  <span>{text}</span>
                </li>
              ))}
            </ol>

            {sent ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
                <p className="flex items-center gap-1.5 text-sm font-bold text-emerald-800">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  Pesan sudah dikirim
                </p>
                <p className="mt-1 text-xs leading-relaxed text-emerald-900/80">
                  Keranjang sudah dikosongkan. Pantau status pesanan secara
                  berkala — admin akan memperbarui status setelah konfirmasi
                  WhatsApp.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({
                    className:
                      "h-11 w-full rounded-lg bg-[#25D366] font-semibold text-[#071C12] hover:bg-[#1FBD5A]",
                  })}
                >
                  <MessageCircle
                    size={17}
                    aria-hidden="true"
                    className="mr-1.5"
                  />
                  Chat Admin Delysa
                  <ArrowRight size={16} aria-hidden="true" className="ml-1.5" />
                </a>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void copyMessage()}
                  className="h-10 w-full rounded-lg border-[#E5E7EB] bg-white font-semibold text-[#1A1A1A] hover:bg-[#F7F7F8]"
                >
                  <Copy size={15} aria-hidden="true" className="mr-1.5" />
                  Salin Pesan
                </Button>
                <Button
                  type="button"
                  onClick={() => void handleConfirmSent()}
                  disabled={isBusy}
                  aria-busy={busy === "sent"}
                  className="h-10 w-full rounded-lg bg-[#BE185D] font-semibold text-white hover:bg-[#9D174D] disabled:bg-[#EAE2DE] disabled:text-[#57534E]"
                >
                  {busy === "sent" ? (
                    <>
                      <Loader2
                        size={15}
                        aria-hidden="true"
                        className="mr-1.5 animate-spin"
                      />
                      Menyimpan…
                    </>
                  ) : (
                    <>
                      <CheckCircle2
                        size={15}
                        aria-hidden="true"
                        className="mr-1.5"
                      />
                      Saya sudah kirim
                    </>
                  )}
                </Button>
              </div>
            )}

            <details className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-[11px] text-[#57534E] sm:text-xs">
              <summary className="cursor-pointer font-semibold text-[#1A1A1A]">
                Pratinjau pesan WhatsApp
              </summary>
              <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-words font-sans leading-relaxed">
                {whatsappMessage}
              </pre>
            </details>

            <div className="flex flex-col gap-2 border-t border-[#E5E7EB] pt-3 sm:flex-row">
              <Link
                to="/status-pesanan/$kodePesanan"
                params={{ kodePesanan: order.code }}
                className={buttonVariants({
                  variant: "outline",
                  className:
                    "h-10 flex-1 rounded-lg border-[#E5E7EB] bg-white font-semibold text-[#1A1A1A] hover:bg-[#F7F7F8]",
                })}
              >
                <Package size={15} aria-hidden="true" className="mr-1.5" />
                Lacak status pesanan
              </Link>
              {!sent && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isBusy}
                    onClick={() => void handleEdit()}
                    aria-busy={busy === "edit"}
                    className="h-10 flex-1 rounded-lg border-[#E5E7EB] bg-white font-semibold text-[#1A1A1A] hover:bg-[#F7F7F8]"
                  >
                    {busy === "edit" ? (
                      <Loader2
                        size={15}
                        aria-hidden="true"
                        className="mr-1.5 animate-spin"
                      />
                    ) : (
                      <Pencil size={15} aria-hidden="true" className="mr-1.5" />
                    )}
                    Ubah pesanan
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={isBusy}
                    onClick={() => void handleCancel()}
                    aria-busy={busy === "cancel"}
                    className="h-10 flex-1 rounded-lg text-[#B91C1C] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                  >
                    {busy === "cancel" ? (
                      <Loader2
                        size={15}
                        aria-hidden="true"
                        className="mr-1.5 animate-spin"
                      />
                    ) : (
                      <Trash2 size={15} aria-hidden="true" className="mr-1.5" />
                    )}
                    Batalkan draft
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-1.5 border-t border-[#E5E7EB] pt-3 text-[10px] text-[#6B7280] sm:text-[11px]">
            <p className="flex items-center gap-1.5">
              <Package size={12} aria-hidden="true" />
              Draft ini belum mengunci stok. Stok dipotong setelah admin
              mengonfirmasi pesanan.
            </p>
            <p>
              Butuh bantuan?{" "}
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#4B5563] underline decoration-[#D1D5DB] underline-offset-2 hover:text-[#1A1A1A]"
              >
                WhatsApp {getWhatsAppDisplay()}
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
