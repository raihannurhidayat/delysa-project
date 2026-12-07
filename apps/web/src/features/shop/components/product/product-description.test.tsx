import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  ProductDescription,
  stripDescriptionFormatting,
} from "./product-description";

describe("ProductDescription", () => {
  it("renders bold, italic, underline, bullet lists, and numbered lists as semantic HTML", () => {
    const markdown = [
      "Buket **mawar peach** dengan *pita satin* dan <u>kartu ucapan</u>.",
      "",
      "- 10 tangkai mawar impor",
      "- Baby breath segar",
      "",
      "1. Potong batang miring",
      "2. Ganti air tiap 2 hari",
    ].join("\n");

    const { container } = render(<ProductDescription text={markdown} />);

    const strong = container.querySelector("strong");
    const em = container.querySelector("em");
    const underline = container.querySelector("u");
    const ulItems = container.querySelectorAll("ul li");
    const olItems = container.querySelectorAll("ol li");

    expect(strong?.textContent).toBe("mawar peach");
    expect(em?.textContent).toBe("pita satin");
    expect(underline?.textContent).toBe("kartu ucapan");
    expect(ulItems).toHaveLength(2);
    expect(ulItems[0]?.textContent).toBe("10 tangkai mawar impor");
    expect(olItems).toHaveLength(2);
    expect(olItems[1]?.textContent).toBe("Ganti air tiap 2 hari");

    // No raw markdown syntax should leak into rendered text
    expect(container.textContent).not.toContain("**");
    expect(container.textContent).not.toContain("<u>");
  });

  it("escapes arbitrary HTML / XSS payloads safely as plain text", () => {
    const xss =
      'Promo <script>alert("xss")</script> dan <img src=x onerror=alert(1)>';
    const { container } = render(<ProductDescription text={xss} />);

    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText(/alert\("xss"\)/i)).toBeInTheDocument();
  });

  it("strips formatting syntax cleanly for excerpts and SEO meta descriptions", () => {
    const raw =
      "Buket **Mawar** *Segar* <u>Premium</u>\n- Isi 15 tangkai\n1. Gratis kartu";

    expect(stripDescriptionFormatting(raw)).toBe(
      "Buket Mawar Segar Premium Isi 15 tangkai Gratis kartu",
    );
  });

  it("handles undefined/null gracefully and formats bold text containing inner asterisks", () => {
    expect(stripDescriptionFormatting(undefined)).toBe("");
    expect(stripDescriptionFormatting(null)).toBe("");

    const { container: emptyContainer } = render(
      <ProductDescription text={undefined} />,
    );
    expect(emptyContainer.textContent).toBe("");

    const { container } = render(
      <ProductDescription text="Dimensi **20 * 30 cm** siap kirim" />,
    );
    expect(container.querySelector("strong")?.textContent).toBe("20 * 30 cm");
  });
});
