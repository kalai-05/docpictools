import { UnsupportedOutputError } from "@/lib/image/compress-core";
import { visiblePart, type CropRect } from "@/lib/image/crop-geometry";
import { withDpi } from "@/lib/image/dpi";
import { type CanvasKit } from "@/lib/image/resize-render";

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
type AnyContext = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
type Source = ImageBitmap | HTMLImageElement | AnyCanvas;

export interface CropRenderSettings {
  crop: CropRect;
  width: number;
  height: number;
  /** Fills areas outside the photo and transparent pixels. */
  background: string;
  type: "image/jpeg" | "image/png";
  /** JPEG quality, 0 to 1. */
  quality: number;
  /** Print resolution to record in the file, or null. */
  dpi: number | null;
}

export interface CropRenderOutcome {
  blob: Blob;
  width: number;
  height: number;
  /**
   * Output pixels per source pixel. Above 1 means the photo is enlarged and
   * may look soft when printed.
   */
  upscale: number;
}

function context(canvas: AnyCanvas): AnyContext {
  const ctx = canvas.getContext("2d") as AnyContext | null;
  if (!ctx) throw new Error("canvas-unavailable");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return ctx;
}

function release(canvas: AnyCanvas) {
  canvas.width = 0;
  canvas.height = 0;
}

/**
 * Crops and resizes a photo to the output size. Only the part of the frame
 * that lies on the photo is drawn (some browsers mishandle source areas
 * outside an image); the rest shows the background colour. Large reductions
 * are done in halving steps for a smooth result.
 */
export async function renderCrop(
  image: ImageBitmap | HTMLImageElement,
  imageWidth: number,
  imageHeight: number,
  settings: CropRenderSettings,
  kit: CanvasKit,
): Promise<CropRenderOutcome> {
  const { crop, width, height } = settings;
  const scale = width / crop.width;
  const output = kit.create(width, height);
  const ctx = context(output);
  ctx.fillStyle = settings.background;
  ctx.fillRect(0, 0, width, height);

  const part = visiblePart(crop, imageWidth, imageHeight);
  let intermediate: AnyCanvas | null = null;
  if (part) {
    const dest = {
      x: (part.x - crop.x) * scale,
      y: (part.y - crop.y) * scale,
      width: part.width * scale,
      height: part.height * scale,
    };
    let source: Source = image;
    let { x, y, width: w, height: h } = part;
    while (w / 2 >= dest.width && h / 2 >= dest.height) {
      const nextW = Math.ceil(w / 2);
      const nextH = Math.ceil(h / 2);
      const step = kit.create(nextW, nextH);
      context(step).drawImage(source, x, y, w, h, 0, 0, nextW, nextH);
      if (intermediate) release(intermediate);
      intermediate = step;
      source = step;
      x = 0;
      y = 0;
      w = nextW;
      h = nextH;
    }
    ctx.drawImage(source, x, y, w, h, dest.x, dest.y, dest.width, dest.height);
  }
  if (intermediate) release(intermediate);

  const blob = await kit.toBlob(
    output,
    settings.type,
    settings.type === "image/jpeg" ? settings.quality : undefined,
  );
  release(output);
  if (!blob) throw new Error("encode-failed");
  if (blob.type !== settings.type) throw new UnsupportedOutputError(settings.type);

  const finalBlob = settings.dpi
    ? new Blob(
        [
          withDpi(
            new Uint8Array(await blob.arrayBuffer()),
            settings.type,
            settings.dpi,
          ) as Uint8Array<ArrayBuffer>,
        ],
        { type: settings.type },
      )
    : blob;
  return { blob: finalBlob, width, height, upscale: scale };
}
