import { SAFE_CANVAS_PIXELS } from "@/lib/image/compress-core";
import { decodeOnMainThread, ImageProcessingError, releaseImage } from "@/lib/image/processing";

/** The decoded photo used for cropping, plus a small copy for the on-screen preview. */
export interface LoadedPhoto {
  bitmap: ImageBitmap;
  width: number;
  height: number;
  /** At most PREVIEW_EDGE px on its longer side. */
  preview: ImageBitmap;
  previewBlob: Blob;
  /** True when the photo was larger than the canvas limit and was reduced. */
  downscaled: boolean;
}

const PREVIEW_EDGE = 1600;

function canvas(width: number, height: number) {
  const element = document.createElement("canvas");
  element.width = width;
  element.height = height;
  const ctx = element.getContext("2d");
  if (!ctx) throw new ImageProcessingError("encode-failed");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return { element, ctx };
}

async function toBitmap(element: HTMLCanvasElement): Promise<ImageBitmap> {
  const bitmap = await createImageBitmap(element);
  element.width = 0;
  element.height = 0;
  return bitmap;
}

async function withPreview(bitmap: ImageBitmap, downscaled: boolean): Promise<LoadedPhoto> {
  const scale = Math.min(1, PREVIEW_EDGE / Math.max(bitmap.width, bitmap.height));
  const { element, ctx } = canvas(
    Math.max(1, Math.round(bitmap.width * scale)),
    Math.max(1, Math.round(bitmap.height * scale)),
  );
  ctx.drawImage(bitmap, 0, 0, element.width, element.height);
  // PNG keeps transparency, so the preview shows the background colour behind it.
  const previewBlob = await new Promise<Blob | null>((resolve) =>
    element.toBlob(resolve, "image/png"),
  );
  if (!previewBlob) throw new ImageProcessingError("encode-failed");
  const preview = await toBitmap(element);
  return { bitmap, width: bitmap.width, height: bitmap.height, preview, previewBlob, downscaled };
}

/**
 * Decodes the photo with its EXIF orientation applied. Photos above the
 * canvas limit every browser supports (about 16.7 megapixels) are reduced to
 * it: far more detail than any ID photo needs. Rejects with an ImageProcessingError.
 */
export async function loadPhoto(file: File): Promise<LoadedPhoto> {
  const { image, width, height } = await decodeOnMainThread(file);
  try {
    const scale = Math.min(1, Math.sqrt(SAFE_CANVAS_PIXELS / (width * height)));
    if (scale === 1 && !(image instanceof HTMLImageElement)) {
      return await withPreview(image, false);
    }
    const { element, ctx } = canvas(
      Math.max(1, Math.floor(width * scale)),
      Math.max(1, Math.floor(height * scale)),
    );
    ctx.drawImage(image, 0, 0, element.width, element.height);
    releaseImage(image);
    return await withPreview(await toBitmap(element), scale < 1);
  } catch (error) {
    releaseImage(image);
    throw error instanceof ImageProcessingError ? error : new ImageProcessingError("encode-failed");
  }
}

/** Turns the photo a quarter turn. The old bitmaps are released. */
export async function rotatePhoto(
  photo: LoadedPhoto,
  direction: "left" | "right",
): Promise<LoadedPhoto> {
  const { element, ctx } = canvas(photo.height, photo.width);
  if (direction === "right") {
    ctx.translate(photo.height, 0);
    ctx.rotate(Math.PI / 2);
  } else {
    ctx.translate(0, photo.width);
    ctx.rotate(-Math.PI / 2);
  }
  ctx.drawImage(photo.bitmap, 0, 0);
  const rotated = await toBitmap(element);
  releasePhoto(photo);
  return withPreview(rotated, photo.downscaled);
}

export function releasePhoto(photo: LoadedPhoto): void {
  photo.bitmap.close();
  photo.preview.close();
}
