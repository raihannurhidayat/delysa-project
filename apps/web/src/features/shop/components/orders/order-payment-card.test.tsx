import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { createDemoOrders } from "~/features/shop/data/orders";
import { formatIDR } from "~/features/shop/lib/format";
import { OrderPaymentCard } from "./order-payment-card";

const NOW = new Date("2026-10-24T12:00:00.000Z");
const ORDERS = createDemoOrders(NOW);

describe("OrderPaymentCard", () => {
  it("renders BCA details, total, and countdown", () => {
    const order = ORDERS.find((item) => item.status === "pending_payment");
    expect(order).toBeDefined();
    if (!order) return;
    render(
      <OrderPaymentCard
        order={{
          ...order,
          paymentDeadline: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        }}
      />,
    );

    expect(screen.getByText("Transfer Manual BCA")).toBeInTheDocument();
    expect(
      screen.getByText(formatIDR(order.totals.grandTotal)),
    ).toBeInTheDocument();
    expect(screen.getByText("054-082-9912")).toBeInTheDocument();
    expect(screen.getByText("a.n. Kartinah")).toBeInTheDocument();
    expect(screen.getByText(/Sisa waktu/)).toBeInTheDocument();
    expect(screen.getByText(/Bayar sebelum/)).toBeInTheDocument();
    expect(screen.queryByTestId("payment-proof-input")).not.toBeInTheDocument();
  });

  it("renders QRIS without a bank account and with a QRIS CTA", () => {
    const order = ORDERS.find((item) => item.status === "pending_verification");
    expect(order).toBeDefined();
    if (!order) return;
    render(<OrderPaymentCard order={order} />);

    expect(screen.getByText("QRIS")).toBeInTheDocument();
    expect(screen.queryByText("054-082-9912")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Minta QRIS via WhatsApp" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Bukti pembayaran sedang diverifikasi admin."),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("payment-proof-input")).not.toBeInTheDocument();
  });

  it("hides the uploader for paid orders", () => {
    const order = ORDERS.find((item) => item.status === "paid");
    expect(order).toBeDefined();
    if (!order) return;
    render(<OrderPaymentCard order={order} />);
    expect(screen.getByText("Pembayaran terverifikasi.")).toBeInTheDocument();
    expect(screen.queryByTestId("payment-proof-input")).not.toBeInTheDocument();
    expect(screen.queryByTestId("upload-success")).not.toBeInTheDocument();
  });

  it("shows the rejection alert and WhatsApp CTA", () => {
    const order = ORDERS.find((item) => item.status === "rejected");
    expect(order).toBeDefined();
    if (!order) return;
    render(<OrderPaymentCard order={order} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Pembayaran ditolak");
    expect(
      screen.getByRole("link", { name: "Konfirmasi via WhatsApp" }),
    ).toBeInTheDocument();
  });

  it("keeps the deadline warning without an uploader", () => {
    const order = ORDERS.find((item) => item.status === "pending_payment");
    expect(order).toBeDefined();
    if (!order) return;
    render(
      <OrderPaymentCard
        order={{
          ...order,
          paymentDeadline: "2026-10-20T00:00:00.000Z",
        }}
      />,
    );
    expect(
      screen.getByText("Batas pembayaran telah lewat"),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("payment-proof-input")).not.toBeInTheDocument();
  });

  it("shows WhatsApp confirmation for a pending draft", () => {
    const order = ORDERS[0];
    expect(order).toBeDefined();
    if (!order) return;
    render(
      <OrderPaymentCard order={{ ...order, status: "pending_confirmation" }} />,
    );

    expect(screen.getByText("Menunggu konfirmasi admin")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Kirim Rincian ke WhatsApp" }),
    ).toBeInTheDocument();
  });
});
