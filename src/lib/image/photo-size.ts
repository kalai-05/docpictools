import { SAFE_CANVAS_PIXELS } from "@/lib/image/compress-core";

/** Units a photo size can be given in. */
export type SizeUnit = "mm" | "in" | "px";

export interface PhotoSizeInput {
  unit: SizeUnit;
  /** As typed, so half-finished input isn't lost. */
  width: string;
  height: string;
  /** Print resolution in dots per inch, used for mm and in. */
  dpi: string;
}

export interface PhotoSize {
  /** Output size in pixels. */
  widthPx: number;
  heightPx: number;
  /** Print resolution written into the file, or null for pixel sizes. */
  dpi: number | null;
}

export type PhotoSizeCheck =
  | { ok: true; size: PhotoSize }
  | { ok: false; errors: { width?: string; height?: string; dpi?: string; total?: string } };

export const DEFAULT_DPI = 300;
export const DPI_RANGE = { min: 72, max: 1200 } as const;
export const MAX_PHOTO_EDGE_PX = 6000;

/** Allowed width and height for each unit. */
export const SIZE_RANGES: Record<SizeUnit, { min: number; max: number; decimals: number }> = {
  mm: { min: 10, max: 300, decimals: 1 },
  in: { min: 0.4, max: 12, decimals: 2 },
  px: { min: 50, max: MAX_PHOTO_EDGE_PX, decimals: 0 },
};

export const unitLabels: Record<SizeUnit, string> = { mm: "mm", in: "inches", px: "pixels" };

function parseNumber(raw: string, decimals: number): number | null {
  const text = raw.trim().replace(",", ".");
  const pattern = decimals === 0 ? /^\d+$/ : new RegExp(`^\\d+(\\.\\d{1,${decimals}})?$`);
  return pattern.test(text) ? Number(text) : null;
}

function format(value: number, unit: SizeUnit): string {
  return unit === "px" ? `${value} px` : `${value} ${unit}`;
}

/** Pixels for a physical length at a given resolution. */
export function toPixels(value: number, unit: Exclude<SizeUnit, "px">, dpi: number): number {
  const inches = unit === "mm" ? value / 25.4 : value;
  return Math.max(1, Math.round(inches * dpi));
}

/** Validates the size fields and works out the output size in pixels. */
export function resolvePhotoSize(input: PhotoSizeInput): PhotoSizeCheck {
  const range = SIZE_RANGES[input.unit];
  const errors: { width?: string; height?: string; dpi?: string; total?: string } = {};
  const describe = (label: string) =>
    input.unit === "px"
      ? `${label} must be a whole number of pixels from ${range.min} to ${range.max}.`
      : `${label} must be from ${format(range.min, input.unit)} to ${format(range.max, input.unit)}${
          range.decimals
            ? `, with up to ${range.decimals} decimal place${range.decimals > 1 ? "s" : ""}`
            : ""
        }.`;

  const width = parseNumber(input.width, range.decimals);
  const height = parseNumber(input.height, range.decimals);
  if (width === null || width < range.min || width > range.max) errors.width = describe("Width");
  if (height === null || height < range.min || height > range.max)
    errors.height = describe("Height");

  let dpi: number | null = null;
  if (input.unit !== "px") {
    dpi = parseNumber(input.dpi, 0);
    if (dpi === null || dpi < DPI_RANGE.min || dpi > DPI_RANGE.max) {
      errors.dpi = `Resolution must be a whole number from ${DPI_RANGE.min} to ${DPI_RANGE.max} dpi.`;
    }
  }
  if (errors.width || errors.height || errors.dpi) return { ok: false, errors };

  const widthPx = input.unit === "px" ? width! : toPixels(width!, input.unit, dpi!);
  const heightPx = input.unit === "px" ? height! : toPixels(height!, input.unit, dpi!);
  if (
    widthPx > MAX_PHOTO_EDGE_PX ||
    heightPx > MAX_PHOTO_EDGE_PX ||
    widthPx * heightPx > SAFE_CANVAS_PIXELS
  ) {
    return {
      ok: false,
      errors: {
        total: `That makes a ${widthPx} × ${heightPx} px image, which is larger than the ${MAX_PHOTO_EDGE_PX} px per side this tool supports. Lower the size or resolution.`,
      },
    };
  }
  return { ok: true, size: { widthPx, heightPx, dpi } };
}

/** "35 × 45 mm" style text for the result. */
export function describePhotoSize(input: PhotoSizeInput): string {
  return `${input.width.trim()} × ${input.height.trim()} ${input.unit}`;
}
