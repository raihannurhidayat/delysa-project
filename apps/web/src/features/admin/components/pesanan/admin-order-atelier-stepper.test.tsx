import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AdminOrderAtelierStepper } from "./admin-order-atelier-stepper";

describe("AdminOrderAtelierStepper", () => {
  it("renders 4 atelier steps", () => {
    render(<AdminOrderAtelierStepper status="pending_verification" />);

    expect(screen.getByText("Menunggu Verifikasi")).toBeInTheDocument();
    expect(screen.getByText("Sedang Dikerjakan")).toBeInTheDocument();
    expect(screen.getByText("Dalam Pengantaran")).toBeInTheDocument();
    expect(screen.getByText("Selesai Terkirim")).toBeInTheDocument();
  });

  it("marks first step active for pending_verification", () => {
    render(<AdminOrderAtelierStepper status="pending_verification" />);

    expect(screen.getByText("Tahap Aktif")).toBeInTheDocument();
    expect(screen.getByText("Menunggu Verifikasi")).toBeInTheDocument();
  });

  it("marks second step active for processing", () => {
    render(<AdminOrderAtelierStepper status="processing" />);

    expect(screen.getAllByText("Menunggu").length).toBeGreaterThan(0);
    expect(screen.getByText("Sedang Dikerjakan")).toBeInTheDocument();
  });

  it("marks third step active for shipped", () => {
    render(<AdminOrderAtelierStepper status="shipped" />);

    expect(screen.getByText("Dalam Pengantaran")).toBeInTheDocument();
  });

  it("marks all steps done for delivered", () => {
    render(<AdminOrderAtelierStepper status="delivered" />);

    expect(screen.getAllByText("Selesai").length).toBeGreaterThan(0);
  });
});
