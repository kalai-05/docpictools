import { SAFE_CANVAS_PIXELS, type OutputMimeType } from "@/lib/image/compress-core";

/**
 * How the image fills the new size when its aspect ratio differs:
 * - stretch: fill exactly, distorting the image
 * - contain: fit inside, adding background around it
 * - cover: fill and crop the overflow, keeping the centre
 */
export type FitMode = "stretch" | "contain" | "cover";

export interface ResizeSettings {
  width: number;
  height: number;
  fit: FitMode;
  outputType: OutputMimeType;
  /** 0 to 1, for JPEG and WebP. */
  quality: number;
  /** CSS colour behind transparent or empty areas, or null to keep them transparent. */
  background: string | null;
}

export interface ResizeOutcome {
  blob: Blob;
  width: number;
  height: number;
}

/** Largest edge accepted for the output. */
export const MAX_OUTPUT_EDGE = 10_000;
/** Largest output area: the canvas limit every current browser supports (16.7 MP). */
export const MAX_OUTPUT_PIXELS = SAFE_CANVAS_PIXELS;

export interface DimensionErrors {
  width?: string;
  height?: string;
  /** Problem with the combination, such as too many pixels. */
  total?: string;
}

export type DimensionCheck =
  { ok: true; width: number; height: number } | { ok: false; errors: DimensionErrors };

function checkEdge(raw: string, label: string): { value?: number; error?: string } {
  const text = raw.trim();
  if (!text) return { error: `Enter a ${label}.` };
  if (!/^\d+$/.test(text))
    return { error: `${capitalize(label)} must be a whole number of pixels.` };
  const value = Number(text);
  if (value < 1) return { error: `${capitalize(label)} must be at least 1 pixel.` };
  if (value > MAX_OUTPUT_EDGE) {
    return {
      error: `${capitalize(label)} can be at most ${MAX_OUTPUT_EDGE.toLocaleString("en")} pixels.`,
    };
  }
  return { value };
}

/** Validates the width and height fields as typed by the user. */
export function validateDimensions(rawWidth: string, rawHeight: string): DimensionCheck {
  const width = checkEdge(rawWidth, "width");
  const height = checkEdge(rawHeight, "height");
  const errors: DimensionErrors = {};
  if (width.error) errors.width = width.error;
  if (height.error) errors.height = height.error;
  if (width.value !== undefined && height.value !== undefined) {
    if (width.value * height.value > MAX_OUTPUT_PIXELS) {
      errors.total = `The new size is ${formatMegapixels(width.value * height.value)}. The maximum is ${formatMegapixels(MAX_OUTPUT_PIXELS)} (for example 4096 × 4096), so it works on every device.`;
    }
    if (!errors.width && !errors.height && !errors.total) {
      return { ok: true, width: width.value, height: height.value };
    }
  }
  return { ok: false, errors };
}

/** Height that keeps the source aspect ratio for a given width (at least 1). */
export function heightForWidth(width: number, sourceWidth: number, sourceHeight: number): number {
  return Math.max(1, Math.round((width * sourceHeight) / sourceWidth));
}

/** Width that keeps the source aspect ratio for a given height (at least 1). */
export function widthForHeight(height: number, sourceWidth: number, sourceHeight: number): number {
  return Math.max(1, Math.round((height * sourceWidth) / sourceHeight));
}

/** True when the target's aspect ratio differs from the source by more than 1%. */
export function aspectDiffers(
  sourceWidth: number,
  sourceHeight: number,
  width: number,
  height: number,
): boolean {
  const source = sourceWidth / sourceHeight;
  return Math.abs(width / height - source) / source > 0.01;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ResizeLayout {
  /** Part of the source image to draw. */
  source: Rect;
  /** Where it lands on the output canvas. */
  dest: Rect;
}

/** Works out which part of the source is drawn where, for each fit mode. */
export function computeLayout(
  sourceWidth: number,
  sourceHeight: number,
  width: number,
  height: number,
  fit: FitMode,
): ResizeLayout {
  const full: Rect = { x: 0, y: 0, width: sourceWidth, height: sourceHeight };
  const canvas: Rect = { x: 0, y: 0, width, height };

  if (fit === "stretch" || !aspectDiffers(sourceWidth, sourceHeight, width, height)) {
    return { source: full, dest: canvas };
  }

  if (fit === "cover") {
    const scale = Math.max(width / sourceWidth, height / sourceHeight);
    const cropWidth = width / scale;
    const cropHeight = height / scale;
    return {
      source: {
        x: (sourceWidth - cropWidth) / 2,
        y: (sourceHeight - cropHeight) / 2,
        width: cropWidth,
        height: cropHeight,
      },
      dest: canvas,
    };
  }

  // contain
  const scale = Math.min(width / sourceWidth, height / sourceHeight);
  const drawWidth = Math.max(1, Math.round(sourceWidth * scale));
  const drawHeight = Math.max(1, Math.round(sourceHeight * scale));
  return {
    source: full,
    dest: {
      x: Math.floor((width - drawWidth) / 2),
      y: Math.floor((height - drawHeight) / 2),
      width: drawWidth,
      height: drawHeight,
    },
  };
}

export function formatMegapixels(pixels: number): string {
  return `${(pixels / 1_000_000).toFixed(1)} megapixels`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
