import { orientedSize, readImageHeader, type ImageFormat } from "@/lib/image/image-header";
import { decodeOnMainThread, ImageProcessingError, releaseImage } from "@/lib/image/processing";
import { MAX_SOURCE_PIXELS } from "@/lib/image/worker-protocol";

export interface PreparedImage {
  format: ImageFormat;
  /** Displayed size in pixels, after EXIF orientation. */
  width: number;
  height: number;
  /** Small preview, so the list doesn't keep every full-size photo decoded. */
  thumbnail: Blob;
}

const THUMBNAIL_EDGE = 320;
/** Enough for the header of almost every file, including large EXIF blocks. */
const HEADER_BYTES = 512 * 1024;

/**
 * Checks that a file really is a supported image and makes its thumbnail.
 * Rejects with an ImageProcessingError ("decode-failed" or "too-large").
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  const start = new Uint8Array(await file.slice(0, HEADER_BYTES).arrayBuffer());
  let header = readImageHeader(start);
  // Only a JPEG can have its size information further in, after large metadata.
  const looksLikeJpeg = start[0] === 0xff && start[1] === 0xd8 && start[2] === 0xff;
  if (!header && looksLikeJpeg && file.size > HEADER_BYTES) {
    header = readImageHeader(new Uint8Array(await file.arrayBuffer()));
  }
  if (!header) throw new ImageProcessingError("decode-failed");
  if (header.width * header.height > MAX_SOURCE_PIXELS) {
    throw new ImageProcessingError("too-large");
  }

  const { width, height } = orientedSize(header);
  const { image } = await decodeOnMainThread(file);
  try {
    const scale = Math.min(1, THUMBNAIL_EDGE / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new ImageProcessingError("encode-failed");
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const type = header.format === "jpeg" ? "image/jpeg" : "image/png";
    const thumbnail = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, type, 0.85),
    );
    canvas.width = 0;
    canvas.height = 0;
    if (!thumbnail) throw new ImageProcessingError("encode-failed");
    return { format: header.format, width, height, thumbnail };
  } finally {
    releaseImage(image);
  }
}
