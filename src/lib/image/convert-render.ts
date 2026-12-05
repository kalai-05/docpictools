import {
  SAFE_CANVAS_PIXELS,
  UnsupportedOutputError,
  type OutputMimeType,
} from "@/lib/image/compress-core";
import { ImageProcessingError } from "@/lib/image/processing";
import { renderResized, type CanvasKit } from "@/lib/image/resize-render";

export interface ConvertSettings {
  outputType: OutputMimeType;
  /** 0 to 1, for JPEG and WebP. */
  quality: number;
  /** Fills transparent areas. Always used for JPEG, which has no transparency. */
  background: string;
}

export interface ConvertOutcome {
  blob: Blob;
  width: number;
  height: number;
}

/**
 * Re-encodes a decoded image at its own size. Pixel dimensions never change:
 * if the browser can't make a canvas this large, it fails with "too-large"
 * (detail "canvas-limit") rather than quietly shrinking the image.
 */
export async function renderConverted(
  image: ImageBitmap | HTMLImageElement,
  width: number,
  height: number,
  settings: ConvertSettings,
  kit: CanvasKit,
): Promise<ConvertOutcome> {
  try {
    return await renderResized(
      image,
      width,
      height,
      {
        width,
        height,
        fit: "stretch",
        outputType: settings.outputType,
        quality: settings.quality,
        background: settings.outputType === "image/jpeg" ? settings.background : null,
      },
      kit,
    );
  } catch (error) {
    if (error instanceof UnsupportedOutputError) throw error;
    if (width * height > SAFE_CANVAS_PIXELS) {
      throw new ImageProcessingError("too-large", "canvas-limit");
    }
    throw error;
  }
}
