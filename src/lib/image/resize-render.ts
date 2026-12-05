import { UnsupportedOutputError } from "@/lib/image/compress-core";
import { computeLayout, type ResizeOutcome, type ResizeSettings } from "@/lib/image/resize-core";

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
type AnyContext = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
type Source = ImageBitmap | HTMLImageElement | AnyCanvas;

export interface CanvasKit {
  create: (width: number, height: number) => AnyCanvas;
  toBlob: (canvas: AnyCanvas, type: string, quality: number | undefined) => Promise<Blob | null>;
}

export const offscreenKit: CanvasKit = {
  create: (width, height) => new OffscreenCanvas(width, height),
  toBlob: (canvas, type, quality) => (canvas as OffscreenCanvas).convertToBlob({ type, quality }),
};

export const domKit: CanvasKit = {
  create: (width, height) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  },
  toBlob: (canvas, type, quality) =>
    new Promise((resolve) => (canvas as HTMLCanvasElement).toBlob(resolve, type, quality)),
};

function context(canvas: AnyCanvas): AnyContext {
  const ctx = canvas.getContext("2d") as AnyContext | null;
  if (!ctx) throw new Error("canvas-unavailable");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return ctx;
}

function release(canvas: AnyCanvas): void {
  canvas.width = 0;
  canvas.height = 0;
}

/**
 * Resizes and encodes an image.
 *
 * Large reductions are done in halving steps: a single big downscale skips
 * most source pixels in some browsers and looks jagged. Each intermediate
 * canvas is at most a quarter of the previous one, so memory stays bounded,
 * and each is released as soon as the next step is drawn.
 *
 * Transparency is preserved for PNG and WebP unless a background colour is
 * set. JPEG has no alpha channel, so a background is always painted (white if
 * none is given) instead of letting transparent areas turn black.
 */
export async function renderResized(
  image: ImageBitmap | HTMLImageElement,
  sourceWidth: number,
  sourceHeight: number,
  settings: ResizeSettings,
  kit: CanvasKit,
  onProgress: (fraction: number) => void = () => {},
): Promise<ResizeOutcome> {
  const layout = computeLayout(
    sourceWidth,
    sourceHeight,
    settings.width,
    settings.height,
    settings.fit,
  );
  let source: Source = image;
  let { x, y, width, height } = layout.source;
  let intermediate: AnyCanvas | null = null;

  while (width / 2 >= layout.dest.width && height / 2 >= layout.dest.height) {
    const nextWidth = Math.ceil(width / 2);
    const nextHeight = Math.ceil(height / 2);
    const step = kit.create(nextWidth, nextHeight);
    context(step).drawImage(source, x, y, width, height, 0, 0, nextWidth, nextHeight);
    if (intermediate) release(intermediate);
    intermediate = step;
    source = step;
    x = 0;
    y = 0;
    width = nextWidth;
    height = nextHeight;
  }
  onProgress(0.5);

  const output = kit.create(settings.width, settings.height);
  const ctx = context(output);
  const background =
    settings.background ?? (settings.outputType === "image/jpeg" ? "#ffffff" : null);
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, settings.width, settings.height);
  }
  const { dest } = layout;
  ctx.drawImage(source, x, y, width, height, dest.x, dest.y, dest.width, dest.height);
  if (intermediate) release(intermediate);
  onProgress(0.7);

  const quality = settings.outputType === "image/png" ? undefined : settings.quality;
  const blob = await kit.toBlob(output, settings.outputType, quality);
  release(output);
  if (!blob) throw new Error("encode-failed");
  // Browsers silently fall back to PNG for formats they can't write.
  if (blob.type !== settings.outputType) throw new UnsupportedOutputError(settings.outputType);
  onProgress(1);
  return { blob, width: settings.width, height: settings.height };
}
