/** Slot pengiriman yang dipakai checkout, pesan WhatsApp, dan tracking. */
export const DELIVERY_SLOTS = [
  { id: "pagi", label: "Pagi", range: "08.00–12.00 WIB" },
  { id: "siang", label: "Siang", range: "12.00–16.00 WIB" },
  { id: "sore", label: "Sore", range: "16.00–20.00 WIB" },
] as const;

export type DeliverySlot = (typeof DELIVERY_SLOTS)[number];

/** Nilai yang disimpan di form/DB, mis. "Pagi (08.00–12.00 WIB)". */
export function deliverySlotValue(slot: DeliverySlot): string {
  return `${slot.label} (${slot.range})`;
}

export const DEFAULT_DELIVERY_SLOT = deliverySlotValue(DELIVERY_SLOTS[0]);

export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const deliveryDateFormatter = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** "2026-12-01" → "Selasa, 1 Desember 2026". */
export function formatDeliveryDate(value?: string | null): string {
  if (!value) return "-";
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return value;
  return deliveryDateFormatter.format(new Date(year, month - 1, day));
}
