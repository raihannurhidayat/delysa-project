import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { CheckoutStepper } from "./checkout-stepper";

describe("CheckoutStepper", () => {
  it("renders all 3 steps with labels", () => {
    render(<CheckoutStepper currentStep="alamat" onStepClick={vi.fn()} />);
    expect(screen.getByText("Review Keranjang")).toBeInTheDocument();
    expect(screen.getByText("Alamat & Jadwal")).toBeInTheDocument();
    expect(screen.getByText("Ringkasan & Kirim")).toBeInTheDocument();
  });

  it("marks the current step with aria-current=step", () => {
    render(<CheckoutStepper currentStep="alamat" onStepClick={vi.fn()} />);
    const current = screen.getByRole("button", {
      name: /Langkah 2: Alamat & Jadwal/,
    });
    expect(current).toHaveAttribute("aria-current", "step");
  });

  it("calls onStepClick for completed steps only", () => {
    const handleClick = vi.fn();
    render(
      <CheckoutStepper currentStep="ringkasan" onStepClick={handleClick} />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Langkah 1: Review Keranjang/ }),
    );
    expect(handleClick).toHaveBeenCalledWith("review");

    handleClick.mockClear();
    fireEvent.click(
      screen.getByRole("button", { name: /Langkah 3: Ringkasan & Kirim/ }),
    );
    expect(handleClick).not.toHaveBeenCalled();
  });
});
