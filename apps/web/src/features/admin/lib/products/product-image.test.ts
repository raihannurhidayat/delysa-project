import { describe, expect, it } from "vitest";
import {
  MAX_PRODUCT_IMAGE_BYTES,
  describeImageUrl,
  formatFileSize,
  validateProductImageFile,
  validateProductImageUrl,
} from "./product-image";

describe("product-image helpers", () => {
  it("accepts valid JPG, PNG, and WEBP files up to 5 MB", () => {
    const jpg = new File(["abc"], "mawar.jpg", { type: "image/jpeg" });
    const png = new File(["abc"], "anggrek.png", { type: "image/png" });
    const webp = new File(["abc"], "buket.webp", { type: "image/webp" });

    expect(validateProductImageFile(jpg)).toBeNull();
    expect(validateProductImageFile(png)).toBeNull();
    expect(validateProductImageFile(webp)).toBeNull();
  });

  it("rejects unsupported formats, empty files, and files over 5 MB", () => {
    const gif = new File(["abc"], "anim.gif", { type: "image/gif" });
    const svg = new File(["<svg/>"], "icon.svg", { type: "image/svg+xml" });
    const empty = new File([], "empty.png", { type: "image/png" });
    const oversized = new File(
      [new Uint8Array(MAX_PRODUCT_IMAGE_BYTES + 1)],
      "huge.jpg",
      { type: "image/jpeg" },
    );

    expect(validateProductImageFile(gif)).toMatch(/JPG, PNG, atau WEBP/i);
    expect(validateProductImageFile(svg)).toMatch(/JPG, PNG, atau WEBP/i);
    expect(validateProductImageFile(empty)).toMatch(/kosong/i);
    expect(validateProductImageFile(oversized)).toMatch(/Maksimal 5 MB/i);
  });

  it("validates http/https image URLs and rejects unsafe or malformed URLs", () => {
    expect(validateProductImageUrl("")).toBeNull();
    expect(
      validateProductImageUrl("https://images.unsplash.com/photo-123"),
    ).toBeNull();
    expect(
      validateProductImageUrl("http://localhost:8000/storage/products/a.png"),
    ).toBeNull();

    expect(validateProductImageUrl("not-a-url")).toMatch(/tidak valid/i);
    expect(validateProductImageUrl("javascript:alert(1)")).toMatch(
      /http:\/\/ atau https:\/\//i,
    );
    expect(validateProductImageUrl(`https://a.com/${"x".repeat(500)}`)).toMatch(
      /500 karakter/i,
    );
  });

  it("formats file sizes and describes server vs external URLs", () => {
    expect(formatFileSize(4096)).toBe("4 KB");
    expect(formatFileSize(2 * 1024 * 1024)).toBe("2.0 MB");

    expect(
      describeImageUrl("http://localhost:8000/storage/products/rose.png"),
    ).toEqual({
      fileName: "rose.png",
      meta: "Tersimpan di server",
    });

    expect(
      describeImageUrl("https://cdn.example.com/flowers/tulip.webp"),
    ).toEqual({
      fileName: "tulip.webp",
      meta: "URL Eksternal • cdn.example.com",
    });
  });
});
