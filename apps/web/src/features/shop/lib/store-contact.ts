/**
 * Satu sumber kontak toko. Nilai default dipakai sebelum setting dari API
 * dimuat; panggil setStoreContact() setelah fetch /store-settings.
 */
export type StoreContact = {
  whatsappNumber: string;
  whatsappDisplay: string;
};

const DEFAULT_STORE_CONTACT: StoreContact = {
  whatsappNumber: "6287836681213",
  whatsappDisplay: "0878-3668-1213",
};

let current: StoreContact = { ...DEFAULT_STORE_CONTACT };
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

export function subscribeStoreContact(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getStoreContact(): StoreContact {
  return current;
}

export function setStoreContact(next: Partial<StoreContact>): StoreContact {
  const raw =
    typeof next.whatsappNumber === "string" && next.whatsappNumber.trim()
      ? next.whatsappNumber.replace(/\D+/g, "")
      : current.whatsappNumber;
  const normalized = raw.startsWith("0") ? `62${raw.slice(1)}` : raw;
  const updated: StoreContact = {
    whatsappNumber: normalized || current.whatsappNumber,
    whatsappDisplay:
      typeof next.whatsappDisplay === "string" && next.whatsappDisplay.trim()
        ? next.whatsappDisplay.trim()
        : current.whatsappDisplay,
  };
  if (
    updated.whatsappNumber === current.whatsappNumber &&
    updated.whatsappDisplay === current.whatsappDisplay
  ) {
    return current;
  }
  current = updated;
  emit();
  return current;
}

export function getWhatsAppNumber(): string {
  return current.whatsappNumber;
}

export function getWhatsAppDisplay(): string {
  return current.whatsappDisplay;
}

export function buildWhatsAppUrl(message?: string): string {
  const base = `https://wa.me/${current.whatsappNumber}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

// Backward-compatible exports; prefer getStoreContact()/getWhatsAppNumber().
export const WHATSAPP_NUMBER = DEFAULT_STORE_CONTACT.whatsappNumber;
export const WHATSAPP_DISPLAY = DEFAULT_STORE_CONTACT.whatsappDisplay;
