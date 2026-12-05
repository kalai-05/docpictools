/**
 * Triggers a browser download for an in-memory Blob. The object URL is revoked
 * right after the click, so no reference to the user's data stays behind.
 */
export function downloadBlob(blob: Blob, fileName: string): void {
  if (typeof window === "undefined") {
    throw new Error("downloadBlob can only run in the browser.");
  }
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = sanitizeFileName(fileName);
    anchor.rel = "noopener";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    // Defer revocation so the browser has started the download first.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

/** Removes path separators and characters that are invalid on common file systems. */
export function sanitizeFileName(name: string): string {
  const cleaned = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").trim();
  return cleaned.length > 0 ? cleaned.slice(0, 200) : "download";
}

/** "photo.png" + "compressed" + "webp" gives "photo-compressed.webp" */
export function deriveFileName(original: string, suffix: string, extension?: string): string {
  const dot = original.lastIndexOf(".");
  const base = dot > 0 ? original.slice(0, dot) : original;
  const ext = extension ?? (dot > 0 ? original.slice(dot + 1) : "");
  return sanitizeFileName(ext ? `${base}-${suffix}.${ext}` : `${base}-${suffix}`);
}
