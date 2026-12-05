import { SAFE_CANVAS_PIXELS } from "@/lib/image/compress-core";
import { type CanvasKit } from "@/lib/image/resize-render";
import { type ConvertImage } from "@/lib/pdf/images-to-pdf";

/** JPEG quality for images that must be re-encoded. High, so the change isn't visible. */
export const CONVERT_JPEG_QUALITY = 0.92;

type Decoded = {
  image: ImageBitmap | HTMLImageElement;
  width: number;
  height: number;
};

/**
 * Re-encodes an image with the Canvas API so it can go into a PDF. The
 * browser applies EXIF orientation while decoding. Images above the canvas
 * limit every browser supports are scaled down to fit it.
 */
export function createConverter(
  kit: CanvasKit,
  decode: (file: Blob) => Promise<Decoded>,
  release: (image: ImageBitmap | HTMLImageElement) => void,
): ConvertImage {
  return async (file, type) => {
    const { image, width, height } = await decode(file);
    try {
      const scale = Math.min(1, Math.sqrt(SAFE_CANVAS_PIXELS / (width * height)));
      const targetWidth = Math.max(1, Math.floor(width * scale));
      const targetHeight = Math.max(1, Math.floor(height * scale));
      const canvas = kit.create(targetWidth, targetHeight);
      const context = canvas.getContext("2d") as
        OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D | null;
      if (!context) throw new Error("canvas-unavailable");
      if (type === "image/jpeg") {
        // JPEG has no transparency; paint white so transparent areas don't turn black.
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, targetWidth, targetHeight);
      }
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, targetWidth, targetHeight);
      const blob = await kit.toBlob(
        canvas,
        type,
        type === "image/jpeg" ? CONVERT_JPEG_QUALITY : undefined,
      );
      canvas.width = 0;
      canvas.height = 0;
      if (!blob || blob.type !== type) throw new Error("encode-failed");
      return {
        bytes: new Uint8Array(await blob.arrayBuffer()),
        downscaled: scale < 1,
      };
    } finally {
      release(image);
    }
  };
}
