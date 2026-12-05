/**
 * Page geometry for turning images into PDF pages. PDF units are points:
 * 72 points = 1 inch = 25.4 mm. The PDF origin is the bottom-left corner.
 */

export type PageSizeChoice = "a4" | "letter" | "image";
export type OrientationChoice = "auto" | "portrait" | "landscape";

export interface PageSettings {
  pageSize: PageSizeChoice;
  orientation: OrientationChoice;
  /** Space around the image on every side, in millimetres. */
  marginMm: number;
}

/** Portrait width and height in points. */
export const PAGE_SIZES: Record<
  Exclude<PageSizeChoice, "image">,
  { width: number; height: number }
> = {
  a4: { width: 595.28, height: 841.89 },
  letter: { width: 612, height: 792 },
};

export const MAX_MARGIN_MM = 50;

/**
 * With "Same as image", one image pixel becomes one CSS pixel (1/96 inch), so
 * the page looks the same size as the image does on screen at 100% zoom.
 */
export const POINTS_PER_PIXEL = 0.75;

/** Largest page side PDF readers accept (200 inches). */
export const MAX_PAGE_POINTS = 14_400;

export function mmToPoints(mm: number): number {
  return (mm * 72) / 25.4;
}

export interface PageLayout {
  pageWidth: number;
  pageHeight: number;
  /** Where the image is drawn, in points from the bottom-left corner. */
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Places an image (by its displayed size in pixels) on a page. On A4 and
 * Letter the image is scaled to fit inside the margins and centred, keeping
 * its proportions. With "image", the page is the image's size plus margins.
 */
export function computePageLayout(
  imageWidth: number,
  imageHeight: number,
  settings: PageSettings,
): PageLayout {
  const margin = mmToPoints(Math.min(Math.max(settings.marginMm, 0), MAX_MARGIN_MM));

  if (settings.pageSize === "image") {
    let width = imageWidth * POINTS_PER_PIXEL;
    let height = imageHeight * POINTS_PER_PIXEL;
    const limit = MAX_PAGE_POINTS - 2 * margin;
    const shrink = Math.min(1, limit / width, limit / height);
    width *= shrink;
    height *= shrink;
    return {
      pageWidth: width + 2 * margin,
      pageHeight: height + 2 * margin,
      x: margin,
      y: margin,
      width,
      height,
    };
  }

  const portrait = PAGE_SIZES[settings.pageSize];
  const landscape =
    settings.orientation === "landscape" ||
    (settings.orientation === "auto" && imageWidth > imageHeight);
  const pageWidth = landscape ? portrait.height : portrait.width;
  const pageHeight = landscape ? portrait.width : portrait.height;
  const boxWidth = pageWidth - 2 * margin;
  const boxHeight = pageHeight - 2 * margin;
  const scale = Math.min(boxWidth / imageWidth, boxHeight / imageHeight);
  const width = imageWidth * scale;
  const height = imageHeight * scale;
  return {
    pageWidth,
    pageHeight,
    x: (pageWidth - width) / 2,
    y: (pageHeight - height) / 2,
    width,
    height,
  };
}

/** [a, b, c, d, e, f]: the PDF transformation matrix that maps the image's unit square. */
export type Matrix = [number, number, number, number, number, number];

/**
 * The matrix that draws a stored image so it fills the given box the right way
 * up, applying its EXIF orientation. This rotates and mirrors the image inside
 * the PDF, so the original JPEG data is kept unchanged instead of re-encoded.
 *
 * A PDF image is drawn into a unit square whose (0, 0) is the bottom-left of
 * the stored picture. Each case maps that square onto the box (x, y, w, h).
 */
export function orientationMatrix(
  orientation: number,
  x: number,
  y: number,
  w: number,
  h: number,
): Matrix {
  switch (orientation) {
    case 2: // mirrored horizontally
      return [-w, 0, 0, h, x + w, y];
    case 3: // rotated 180°
      return [-w, 0, 0, -h, x + w, y + h];
    case 4: // mirrored vertically
      return [w, 0, 0, -h, x, y + h];
    case 5: // mirrored along the top-left to bottom-right diagonal
      return [0, -h, -w, 0, x + w, y + h];
    case 6: // needs a 90° clockwise turn
      return [0, -h, w, 0, x, y + h];
    case 7: // mirrored along the other diagonal
      return [0, h, w, 0, x, y];
    case 8: // needs a 90° anticlockwise turn
      return [0, h, -w, 0, x + w, y];
    default:
      return [w, 0, 0, h, x, y];
  }
}

export type MarginCheck = { ok: true; value: number } | { ok: false; error: string };

/** Validates a margin typed by the user, in millimetres (up to one decimal place). */
export function validateMargin(raw: string): MarginCheck {
  const text = raw.trim().replace(",", ".");
  if (!text) return { ok: false, error: "Enter a margin in millimetres." };
  if (!/^\d+(\.\d)?$/.test(text)) {
    return { ok: false, error: "Use a number such as 10 or 12.5." };
  }
  const value = Number(text);
  if (value > MAX_MARGIN_MM) {
    return {
      ok: false,
      error: `The margin can be at most ${MAX_MARGIN_MM} mm.`,
    };
  }
  return { ok: true, value };
}
