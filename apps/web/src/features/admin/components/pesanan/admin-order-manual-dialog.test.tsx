import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ManualOrderFormValues } from "../../lib/pesanan/manual-order";
import { AdminOrderManualDialog } from "./admin-order-manual-dialog";

function renderDialog(onSubmit: (values: ManualOrderFormValues) => void) {
  render(
    <AdminOrderManualDialog
      open={true}
      onOpenChange={() => {}}
      onSubmit={onSubmit}
    />,
  );
}

const VALID_VALUES = {
  recipientName: "Amelia Lestari",
  recipientPhone: "0812-3456-7890",
  shippingAddress: "Jl. HZ Mustofa No. 10, Tasikmalaya",
  customNote: "",
};

describe("AdminOrderManualDialog", () => {
  it("shows per-field validation errors when submitted empty", async () => {
    renderDialog(vi.fn());

    fireEvent.click(screen.getByRole("button", { name: "Simpan Pesanan" }));

    await waitFor(() => {
      expect(
        screen.getByText("Nama produk minimal 2 karakter"),
      ).toBeInTheDocument();
    });
  });

  it("submits typed values through onSubmit", async () => {
    const onSubmit = vi.fn<(values: ManualOrderFormValues) => void>();
    renderDialog(onSubmit);

    fireEvent.change(screen.getByLabelText("Nama Produk 1"), {
      target: { value: "Buket Mawar Wisuda" },
    });
    fireEvent.change(screen.getByLabelText("Jumlah 1"), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText("Harga (Rp) 1"), {
      target: { value: "370000" },
    });
    fireEvent.change(screen.getByLabelText("Nama Penerima"), {
      target: { value: VALID_VALUES.recipientName },
    });
    fireEvent.change(screen.getByLabelText("Nomor WhatsApp"), {
      target: { value: VALID_VALUES.recipientPhone },
    });
    fireEvent.change(screen.getByLabelText("Alamat Pengiriman"), {
      target: { value: VALID_VALUES.shippingAddress },
    });

    fireEvent.click(screen.getByRole("button", { name: "Simpan Pesanan" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalled();
    });

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const values = onSubmit.mock.calls[0]?.[0];
    expect(values).toMatchObject({
      items: [
        { name: "Buket Mawar Wisuda", qty: 2, price: 370000 },
      ],
      recipientName: VALID_VALUES.recipientName,
      recipientPhone: VALID_VALUES.recipientPhone,
      shippingAddress: VALID_VALUES.shippingAddress,
    });
  });

  it("supports adding and removing multiple items", async () => {
    const onSubmit = vi.fn<(values: ManualOrderFormValues) => void>();
    renderDialog(onSubmit);

    fireEvent.click(screen.getByRole("button", { name: "Tambah Item" }));
    expect(screen.getByLabelText("Nama Produk 2")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Nama Produk 1"), {
      target: { value: "Buket Mawar" },
    });
    fireEvent.change(screen.getByLabelText("Jumlah 1"), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByLabelText("Harga (Rp) 1"), {
      target: { value: "150000" },
    });
    fireEvent.change(screen.getByLabelText("Nama Produk 2"), {
      target: { value: "Kartu Ucapan" },
    });
    fireEvent.change(screen.getByLabelText("Jumlah 2"), {
      target: { value: "3" },
    });
    fireEvent.change(screen.getByLabelText("Harga (Rp) 2"), {
      target: { value: "25000" },
    });
    fireEvent.change(screen.getByLabelText("Nama Penerima"), {
      target: { value: VALID_VALUES.recipientName },
    });
    fireEvent.change(screen.getByLabelText("Nomor WhatsApp"), {
      target: { value: VALID_VALUES.recipientPhone },
    });
    fireEvent.change(screen.getByLabelText("Alamat Pengiriman"), {
      target: { value: VALID_VALUES.shippingAddress },
    });

    fireEvent.click(screen.getByRole("button", { name: "Simpan Pesanan" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    expect(onSubmit.mock.calls[0]?.[0].items).toHaveLength(2);
    expect(onSubmit.mock.calls[0]?.[0].items[1]).toMatchObject({
      name: "Kartu Ucapan",
      qty: 3,
      price: 25000,
    });
  });

  it("marks required qty range invalid", async () => {
    renderDialog(vi.fn());

    fireEvent.change(screen.getByLabelText("Nama Produk 1"), {
      target: { value: "Buket Mawar" },
    });
    fireEvent.change(screen.getByLabelText("Jumlah 1"), {
      target: { value: "0" },
    });
    fireEvent.change(screen.getByLabelText("Harga (Rp) 1"), {
      target: { value: "370000" },
    });
    fireEvent.change(screen.getByLabelText("Nama Penerima"), {
      target: { value: VALID_VALUES.recipientName },
    });
    fireEvent.change(screen.getByLabelText("Nomor WhatsApp"), {
      target: { value: VALID_VALUES.recipientPhone },
    });
    fireEvent.change(screen.getByLabelText("Alamat Pengiriman"), {
      target: { value: VALID_VALUES.shippingAddress },
    });

    fireEvent.click(screen.getByRole("button", { name: "Simpan Pesanan" }));

    await waitFor(() => {
      expect(screen.getByText("Jumlah minimal 1")).toBeInTheDocument();
    });
  });
});
