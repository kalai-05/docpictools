import {
  UnsupportedOutputError,
  type Encoder,
  type OutputMimeType,
} from "@/lib/image/compress-core";

type Drawable = ImageBitmap | HTMLImageElement;
type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
type AnyContext = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

/**
 * Draws the image at the requested size and encodes it. JPEG has no alpha
 * channel, so transparent areas are filled with white instead of turning black.
 */
async function drawAndEncode(
  canvas: AnyCanvas,
  image: Drawable,
  type: OutputMimeType,
  quality: number | undefined,
  toBlob: (canvas: AnyCanvas) => Promise<Blob | null>,
): Promise<Blob> {
  const context = canvas.getContext("2d") as AnyContext | null;
  if (!context) throw new Error("canvas-unavailable");
  if (type === "image/jpeg") {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const blob = await toBlob(canvas);
  // Release the pixel buffer straight away; large canvases hold a lot of memory.
  canvas.width = 0;
  canvas.height = 0;

  if (!blob) throw new Error("encode-failed");
  // Browsers silently fall back to PNG for formats they can't write (e.g. WebP in Safari).
  if (blob.type !== type) throw new UnsupportedOutputError(type);
  return blob;
}

/** Encoder for Web Workers, using OffscreenCanvas. */
export function createOffscreenEncoder(image: ImageBitmap, type: OutputMimeType): Encoder {
  return (width, height, quality) =>
    drawAndEncode(new OffscreenCanvas(width, height), image, type, quality, (canvas) =>
      (canvas as OffscreenCanvas).convertToBlob({ type, quality }),
    );
}

/** Main-thread fallback encoder for browsers without OffscreenCanvas. */
export function createCanvasEncoder(image: Drawable, type: OutputMimeType): Encoder {
  return (width, height, quality) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return drawAndEncode(
      canvas,
      image,
      type,
      quality,
      (target) =>
        new Promise((resolve) => (target as HTMLCanvasElement).toBlob(resolve, type, quality)),
    );
  };
}

/**
 * Decodes an image file with its EXIF orientation applied, so photos taken
 * sideways come out the right way up.
 */
export async function decodeImage(file: Blob): Promise<ImageBitmap> {
  return createImageBitmap(file, { imageOrientation: "from-image" });
}

/** Main-thread decode fallback for browsers whose createImageBitmap fails on a file. */
export function decodeWithImageElement(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode-failed"));
    };
    image.src = url;
  });
}
