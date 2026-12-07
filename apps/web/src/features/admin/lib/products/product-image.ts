export const ALLOWED_PRODUCT_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const ALLOWED_PRODUCT_IMAGE_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
] as const;

export const PRODUCT_IMAGE_ACCEPT =
  "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";

export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateProductImageFile(file: File): string | null {
  if (file.size <= 0) {
    return "File gambar kosong atau tidak valid.";
  }

  if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
    return `Ukuran foto terlalu besar (${formatFileSize(file.size)}). Maksimal 5 MB.`;
  }

  const ext = file.name.split(".").pop()?.trim().toLowerCase() ?? "";
  const mime = file.type.trim().toLowerCase();

  const hasValidMime = (
    ALLOWED_PRODUCT_IMAGE_MIME_TYPES as readonly string[]
  ).includes(mime);
  const hasValidExt = (
    ALLOWED_PRODUCT_IMAGE_EXTENSIONS as readonly string[]
  ).includes(ext);

  if (mime !== "" && !hasValidMime) {
    return "Format foto harus JPG, PNG, atau WEBP.";
  }

  if (mime === "" && !hasValidExt) {
    return "Format foto harus JPG, PNG, atau WEBP.";
  }

  if (ext !== "" && !hasValidExt) {
    return "Ekstensi file foto harus .jpg, .jpeg, .png, atau .webp.";
  }

  return null;
}

export function validateProductImageUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.length > 500) {
    return "URL gambar terlalu panjang (maksimal 500 karakter).";
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "URL foto harus diawali http:// atau https://.";
    }
    return null;
  } catch {
    return "Format URL foto tidak valid. Contoh: https://example.com/foto.jpg";
  }
}

export function describeImageUrl(url: string): {
  fileName: string;
  meta: string;
} {
  const trimmed = url.trim();
  if (!trimmed) {
    return {
      fileName: "Belum ada foto dipilih",
      meta: "JPG, PNG, atau WEBP • Maks. 5 MB",
    };
  }

  try {
    const parsed = new URL(trimmed);
    const segment = parsed.pathname.split("/").filter(Boolean).pop();
    const fileName = segment ? decodeURIComponent(segment) : parsed.hostname;
    const isServerUpload = parsed.pathname.includes("/storage/");
    return {
      fileName,
      meta: isServerUpload
        ? "Tersimpan di server"
        : `URL Eksternal • ${parsed.hostname}`,
    };
  } catch {
    return {
      fileName: "URL foto tidak valid",
      meta: "Periksa format URL (http/https)",
    };
  }
}
