import { describe, it, expect } from "vitest";
import {
  checkoutFormSchema,
  checkoutSearchSchema,
  alamatStepSchema,
  type CheckoutFormData,
} from "./checkout-schema";

const SCHEDULE = {
  deliveryDate: "2026-12-05",
  deliverySlot: "Pagi (08.00–12.00 WIB)",
};

describe("checkoutFormSchema", () => {
  it("validates full form data", () => {
    const data: CheckoutFormData = {
      step: "alamat",
      recipientName: "Budi",
      recipientPhone: "08123456789",
      shippingAddress: "Jl. Pancasila 123",
      ...SCHEDULE,
      customNote: "Note",
      paymentMethod: "",
      confirmed: false,
    };
    const result = checkoutFormSchema.safeParse(data);
    expect(result.success).toBe(true);
  });

  it("validates when buyerPhoneSameAsRecipient is false and buyerPhone is valid", () => {
    const result = checkoutFormSchema.safeParse({
      step: "alamat",
      recipientName: "Budi Santoso",
      recipientPhone: "08123456789",
      buyerPhoneSameAsRecipient: false,
      buyerPhone: "081298765432",
      shippingAddress: "Jl. Pancasila 123",
      ...SCHEDULE,
      customNote: "",
      confirmed: false,
    });
    expect(result.success).toBe(true);
  });

  it("rejects when buyerPhoneSameAsRecipient is false but buyerPhone is missing or invalid", () => {
    const resultMissing = checkoutFormSchema.safeParse({
      step: "alamat",
      recipientName: "Budi Santoso",
      recipientPhone: "08123456789",
      buyerPhoneSameAsRecipient: false,
      buyerPhone: "",
      shippingAddress: "Jl. Pancasila 123",
      ...SCHEDULE,
      customNote: "",
      confirmed: false,
    });
    expect(resultMissing.success).toBe(false);

    const resultTooShort = checkoutFormSchema.safeParse({
      step: "alamat",
      recipientName: "Budi Santoso",
      recipientPhone: "08123456789",
      buyerPhoneSameAsRecipient: false,
      buyerPhone: "12345",
      shippingAddress: "Jl. Pancasila 123",
      ...SCHEDULE,
      customNote: "",
      confirmed: false,
    });
    expect(resultTooShort.success).toBe(false);
  });

  it("rejects invalid phone", () => {
    const result = checkoutFormSchema.safeParse({
      step: "alamat",
      recipientName: "Test",
      recipientPhone: "123",
      shippingAddress: "Alamat lengkap",
      ...SCHEDULE,
      customNote: "",
      confirmed: false,
    });
    expect(result.success).toBe(false);
  });

  it("requires a delivery date and slot for the alamat step", () => {
    const result = checkoutFormSchema.safeParse({
      step: "alamat",
      recipientName: "Budi",
      recipientPhone: "08123456789",
      shippingAddress: "Jl. Pancasila 123",
      deliveryDate: "",
      deliverySlot: "",
      customNote: "",
      confirmed: false,
    });
    expect(result.success).toBe(false);
  });

  it("validates review step with no data", () => {
    const result = checkoutFormSchema.safeParse({
      step: "review",
      recipientName: "",
      recipientPhone: "",
      shippingAddress: "",
      customNote: "",
      confirmed: false,
    });
    expect(result.success).toBe(true);
  });

  it("requires confirmed true for ringkasan step", () => {
    const result = checkoutFormSchema.safeParse({
      step: "ringkasan",
      recipientName: "Test",
      recipientPhone: "08123456789",
      shippingAddress: "Alamat lengkap",
      ...SCHEDULE,
      customNote: "",
      confirmed: false,
    });
    expect(result.success).toBe(false);
  });
});

describe("checkoutSearchSchema", () => {
  it("defaults to review when step is absent", () => {
    expect(checkoutSearchSchema.parse({})).toEqual({ step: "review" });
  });

  it("keeps a valid step", () => {
    expect(checkoutSearchSchema.parse({ step: "ringkasan" })).toEqual({
      step: "ringkasan",
    });
  });

  it("falls back to review for the removed payment step", () => {
    expect(checkoutSearchSchema.parse({ step: "bayar" })).toEqual({
      step: "review",
    });
  });

  it("falls back to review for invalid step", () => {
    expect(checkoutSearchSchema.parse({ step: "hacked" })).toEqual({
      step: "review",
    });
  });
});

describe("alamatStepSchema", () => {
  it("returns Indonesian messages", () => {
    const result = alamatStepSchema.safeParse({
      recipientName: "A",
      recipientPhone: "123",
      shippingAddress: "pendek",
      ...SCHEDULE,
      customNote: "",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((issue) => issue.message);
      expect(messages).toContain("Nama penerima minimal 2 karakter");
      expect(messages).toContain("Nomor HP minimal 9 digit");
      expect(messages).toContain("Alamat minimal 10 karakter");
    }
  });

  it("rejects phone with letters", () => {
    const result = alamatStepSchema.safeParse({
      recipientName: "Budi",
      recipientPhone: "0812abc6789",
      shippingAddress: "Jl. Pancasila No. 123",
      ...SCHEDULE,
      customNote: "",
    });
    expect(result.success).toBe(false);
  });
});
