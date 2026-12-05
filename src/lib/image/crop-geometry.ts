/**
 * Geometry for a crop frame with a fixed aspect ratio, in source-image pixels.
 *
 * The frame may extend a little past the photo's edges (up to MARGIN of the
 * photo's size on each side), for photos framed too tightly. Those areas are
 * filled with the chosen background colour.
 */

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** How far past each edge the frame may go, as a fraction of the photo's size. */
export const CROP_MARGIN = 0.25;

export type Corner = "nw" | "ne" | "sw" | "se";

/** Smallest frame width, so the frame stays usable. */
function minWidth(imageWidth: number, imageHeight: number, aspect: number): number {
  return Math.max(8, Math.min(imageWidth, imageHeight * aspect) * 0.05);
}

/** Largest frame width that fits inside the extended area. */
export function maxCropWidth(imageWidth: number, imageHeight: number, aspect: number): number {
  const scale = 1 + 2 * CROP_MARGIN;
  return Math.min(imageWidth * scale, imageHeight * scale * aspect);
}

export function cropWidthRange(imageWidth: number, imageHeight: number, aspect: number) {
  return {
    min: minWidth(imageWidth, imageHeight, aspect),
    max: maxCropWidth(imageWidth, imageHeight, aspect),
  };
}

/** Keeps the frame's size within limits, its shape at `aspect`, and inside the extended area. */
export function clampCrop(
  crop: CropRect,
  imageWidth: number,
  imageHeight: number,
  aspect: number,
): CropRect {
  const { min, max } = cropWidthRange(imageWidth, imageHeight, aspect);
  const width = Math.min(max, Math.max(min, crop.width));
  const height = width / aspect;
  const left = -CROP_MARGIN * imageWidth;
  const top = -CROP_MARGIN * imageHeight;
  const right = imageWidth * (1 + CROP_MARGIN);
  const bottom = imageHeight * (1 + CROP_MARGIN);
  return {
    x: Math.min(right - width, Math.max(left, crop.x)),
    y: Math.min(bottom - height, Math.max(top, crop.y)),
    width,
    height,
  };
}

/** The largest frame of this shape that fits inside the photo, centred. */
export function initialCrop(imageWidth: number, imageHeight: number, aspect: number): CropRect {
  const width = Math.min(imageWidth, imageHeight * aspect);
  const height = width / aspect;
  return { x: (imageWidth - width) / 2, y: (imageHeight - height) / 2, width, height };
}

/** Changes the frame's shape, keeping its centre and roughly its area. */
export function reshapeCrop(
  crop: CropRect,
  aspect: number,
  imageWidth: number,
  imageHeight: number,
): CropRect {
  const area = crop.width * crop.height;
  const width = Math.sqrt(area * aspect);
  const height = width / aspect;
  const cx = crop.x + crop.width / 2;
  const cy = crop.y + crop.height / 2;
  return clampCrop(
    { x: cx - width / 2, y: cy - height / 2, width, height },
    imageWidth,
    imageHeight,
    aspect,
  );
}

export function moveCrop(
  crop: CropRect,
  dx: number,
  dy: number,
  imageWidth: number,
  imageHeight: number,
  aspect: number,
): CropRect {
  return clampCrop({ ...crop, x: crop.x + dx, y: crop.y + dy }, imageWidth, imageHeight, aspect);
}

/** Resizes from the centre to a new width. */
export function zoomCrop(
  crop: CropRect,
  width: number,
  imageWidth: number,
  imageHeight: number,
  aspect: number,
): CropRect {
  const { min, max } = cropWidthRange(imageWidth, imageHeight, aspect);
  const w = Math.min(max, Math.max(min, width));
  const h = w / aspect;
  const cx = crop.x + crop.width / 2;
  const cy = crop.y + crop.height / 2;
  return clampCrop(
    { x: cx - w / 2, y: cy - h / 2, width: w, height: h },
    imageWidth,
    imageHeight,
    aspect,
  );
}

/**
 * Resizes by dragging a corner by (dx, dy) from where the drag started. The
 * opposite corner stays put, and the shape is kept.
 */
export function resizeFromCorner(
  start: CropRect,
  corner: Corner,
  dx: number,
  dy: number,
  imageWidth: number,
  imageHeight: number,
  aspect: number,
): CropRect {
  const sx = corner === "ne" || corner === "se" ? 1 : -1;
  const sy = corner === "sw" || corner === "se" ? 1 : -1;
  // Follow whichever direction the pointer moved further, in frame proportions.
  const fromX = start.width + sx * dx;
  const fromY = (start.height + sy * dy) * aspect;
  const { min } = cropWidthRange(imageWidth, imageHeight, aspect);

  // Largest width that keeps the anchored corner fixed and stays in the extended area.
  const anchorX = sx > 0 ? start.x : start.x + start.width;
  const anchorY = sy > 0 ? start.y : start.y + start.height;
  const limitX =
    sx > 0 ? imageWidth * (1 + CROP_MARGIN) - anchorX : anchorX + CROP_MARGIN * imageWidth;
  const limitY =
    sy > 0 ? imageHeight * (1 + CROP_MARGIN) - anchorY : anchorY + CROP_MARGIN * imageHeight;
  const width = Math.max(min, Math.min(Math.max(fromX, fromY), limitX, limitY * aspect));
  const height = width / aspect;
  return {
    x: sx > 0 ? anchorX : anchorX - width,
    y: sy > 0 ? anchorY : anchorY - height,
    width,
    height,
  };
}

/** The part of the frame that lies on the photo, or null if none does. */
export function visiblePart(
  crop: CropRect,
  imageWidth: number,
  imageHeight: number,
): CropRect | null {
  const x = Math.max(0, crop.x);
  const y = Math.max(0, crop.y);
  const right = Math.min(imageWidth, crop.x + crop.width);
  const bottom = Math.min(imageHeight, crop.y + crop.height);
  if (right <= x || bottom <= y) return null;
  return { x, y, width: right - x, height: bottom - y };
}
