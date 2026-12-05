import { z } from "zod";

/** Accepted MIME types per input kind. Keep in sync with each tool's `accept` attribute. */
export const ACCEPTED_MIME_TYPES = {
  image: ["image/jpeg", "image/png", "image/webp"],
  /** What the Image Converter can open: also GIF, BMP and AVIF. */
  convertible: [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/bmp",
    "image/x-ms-bmp",
    "image/avif",
  ],
  pdf: ["application/pdf"],
} as const;

export type FileKind = keyof typeof ACCEPTED_MIME_TYPES;

/** Extensions accepted when the browser reports no MIME type (this happens on some systems). */
const ACCEPTED_EXTENSIONS: Record<FileKind, readonly string[]> = {
  image: ["jpg", "jpeg", "png", "webp"],
  convertible: ["jpg", "jpeg", "jfif", "png", "webp", "gif", "bmp", "avif"],
  pdf: ["pdf"],
};

function hasAcceptedType(file: File, kind: FileKind): boolean {
  const accepted: readonly string[] = ACCEPTED_MIME_TYPES[kind];
  if (accepted.includes(file.type)) return true;
  if (file.type !== "") return false;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return ACCEPTED_EXTENSIONS[kind].includes(extension);
}

/** Default per-file ceilings. Processing happens in memory, so limits protect the user's device. */
export const MAX_FILE_SIZE_BYTES: Record<FileKind, number> = {
  image: 25 * 1024 * 1024,
  convertible: 25 * 1024 * 1024,
  pdf: 100 * 1024 * 1024,
};

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"] as const;
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  // "25.0 MB" reads better as "25 MB"; keep one decimal otherwise ("2.4 MB").
  const rounded = unitIndex === 0 ? value.toFixed(0) : value.toFixed(1).replace(/\.0$/, "");
  return `${rounded} ${units[unitIndex]}`;
}

/** Builds a Zod schema that validates a single File for the given kind. */
export function createFileSchema(kind: FileKind, maxBytes = MAX_FILE_SIZE_BYTES[kind]) {
  return z
    .instanceof(File, { message: "Please choose a file." })
    .refine((file) => file.size > 0, { message: "The selected file is empty." })
    .refine((file) => file.size <= maxBytes, {
      message: `This file is too large. Files must be ${formatBytes(maxBytes)} or smaller.`,
    })
    .refine((file) => hasAcceptedType(file, kind), {
      message: `This file type isn't supported. Please choose a ${ACCEPTED_FORMAT_LABELS[kind]} file.`,
    });
}

export type FileValidationResult = { ok: true; file: File } | { ok: false; error: string };

/** Human-readable list of accepted formats, used in upload hints. */
export const ACCEPTED_FORMAT_LABELS: Record<FileKind, string> = {
  image: "JPG, PNG or WebP",
  convertible: "JPG, PNG, WebP, GIF, BMP or AVIF",
  pdf: "PDF",
};

/** Values for an <input type="file"> accept attribute (MIME types plus extensions). */
export const ACCEPT_ATTRIBUTE: Record<FileKind, string> = {
  image: "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp",
  convertible:
    "image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif,.jpg,.jpeg,.jfif,.png,.webp,.gif,.bmp,.avif",
  pdf: "application/pdf,.pdf",
};

export function validateFile(
  file: unknown,
  kind: FileKind,
  maxBytes = MAX_FILE_SIZE_BYTES[kind],
): FileValidationResult {
  const result = createFileSchema(kind, maxBytes).safeParse(file);
  if (result.success) return { ok: true, file: result.data };
  return { ok: false, error: result.error.issues[0]?.message ?? "Invalid file." };
}
