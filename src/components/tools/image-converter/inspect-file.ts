import {
  INSPECT_BYTES,
  inspectImage,
  needsWholeFile,
  type SourceInfo,
} from "@/lib/image/convert-core";
import { decodeOnMainThread, ImageProcessingError, releaseImage } from "@/lib/image/processing";

export type InspectResult =
  | { ok: true; info: SourceInfo; thumbnail: Blob }
  | { ok: false; reason: "unsupported" | "undecodable" | "too-large"; info: SourceInfo | null };

const THUMBNAIL_EDGE = 160;

/**
 * Checks what a file really is and makes a small thumbnail. A failed
 * thumbnail means this browser can't open the file (for example AVIF in an
 * older browser), so the file is turned away before conversion.
 */
export async function inspectFile(file: File): Promise<InspectResult> {
  let bytes = new Uint8Array(await file.slice(0, INSPECT_BYTES).arrayBuffer());
  if (needsWholeFile(bytes) && file.size > bytes.length) {
    bytes = new Uint8Array(await file.arrayBuffer());
  }
  const info = inspectImage(bytes);
  if (!info) return { ok: false, reason: "unsupported", info: null };
  const thumbnail = await makeThumbnail(file);
  if (thumbnail === "too-large") return { ok: false, reason: "too-large", info };
  return thumbnail ? { ok: true, info, thumbnail } : { ok: false, reason: "undecodable", info };
}

async function makeThumbnail(file: File): Promise<Blob | "too-large" | null> {
  let source: ImageBitmap | HTMLImageElement | null = null;
  try {
    try {
      // Decodes straight to a small size where supported.
      source = await createImageBitmap(file, {
        imageOrientation: "from-image",
        resizeHeight: THUMBNAIL_EDGE,
        resizeQuality: "medium",
      });
    } catch {
      source = (await decodeOnMainThread(file)).image;
    }
    const width = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
    const height = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
    if (!width || !height) return null;
    const scale = Math.min(1, THUMBNAIL_EDGE / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.imageSmoothingQuality = "high";
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    canvas.width = 0;
    canvas.height = 0;
    return blob;
  } catch (error) {
    return error instanceof ImageProcessingError && error.code === "too-large" ? "too-large" : null;
  } finally {
    if (source) releaseImage(source);
  }
}
