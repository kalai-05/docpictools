/**
 * Environment-independent image compression logic.
 *
 * The caller supplies an `encode` function that draws the decoded image at a
 * given size and encodes it (OffscreenCanvas in a worker, or a regular canvas
 * on the main thread). Keeping the search logic here makes it unit-testable
 * with a fake encoder.
 */

export type OutputMimeType = "image/jpeg" | "image/png" | "image/webp";

export interface CompressSettings {
  outputType: OutputMimeType;
  /**
   * Encoder quality from 0 to 1 for JPEG and WebP. In target-size mode it is
   * the highest quality the search may use. Ignored for PNG (lossless).
   */
  quality: number;
  /** Aim for a file at or below this many bytes. null means quality mode. */
  targetBytes: number | null;
  /** In target-size mode, never reduce width and height to reach the target. */
  keepDimensions: boolean;
}

export interface CompressOutcome {
  blob: Blob;
  width: number;
  height: number;
  /** Encoder quality used (0 to 1), or null for PNG. */
  quality: number | null;
  /**
   * Target-size mode only: true when the output was measured to be at or below
   * the target, false when it wasn't reachable. null in quality mode.
   */
  targetMet: boolean | null;
  /** Width and height were reduced to reach the target size. */
  resizedForTarget: boolean;
  /** Width and height were reduced because the image exceeded this browser's canvas limit. */
  downscaledForDevice: boolean;
}

export type Encoder = (width: number, height: number, quality: number | undefined) => Promise<Blob>;

/** Thrown by encoders when the browser can't produce the requested format. */
export class UnsupportedOutputError extends Error {
  constructor(public readonly mimeType: string) {
    super(`This browser cannot create ${mimeType} images.`);
    this.name = "UnsupportedOutputError";
  }
}

/** Lowest JPEG/WebP quality the target search will try. */
export const MIN_QUALITY = 0.05;
/** Canvas area that every current browser supports (iOS Safari's limit). */
export const SAFE_CANVAS_PIXELS = 16_777_216;
/** Smallest edge the target search will shrink an image to. */
const MIN_EDGE_PX = 16;
const QUALITY_SEARCH_STEPS = 6;
const SCALE_SEARCH_STEPS = 7;

export function isLossy(type: OutputMimeType): boolean {
  return type !== "image/png";
}

interface Candidate {
  blob: Blob;
  width: number;
  height: number;
  quality: number | null;
}

export async function compressImageData(
  sourceWidth: number,
  sourceHeight: number,
  settings: CompressSettings,
  encode: Encoder,
  onProgress: (fraction: number) => void = () => {},
): Promise<CompressOutcome> {
  const lossy = isLossy(settings.outputType);
  const maxQuality = clamp(settings.quality, MIN_QUALITY, 1);
  const target = settings.targetBytes;

  // Progress is an estimate: the number of encodes depends on the image.
  const expectedEncodes = target === null ? 1 : lossy ? 16 : 9;
  let encodes = 0;
  let baseScale = 1;
  let downscaledForDevice = false;
  let smallest: Candidate | null = null;

  const dimensionsAt = (scale: number) => ({
    width: Math.max(1, Math.round(sourceWidth * baseScale * scale)),
    height: Math.max(1, Math.round(sourceHeight * baseScale * scale)),
  });

  async function encodeAt(scale: number, quality: number): Promise<Candidate> {
    const { width, height } = dimensionsAt(scale);
    const usedQuality = lossy ? quality : null;
    const blob = await encode(width, height, usedQuality ?? undefined);
    encodes += 1;
    onProgress(Math.min(0.99, encodes / expectedEncodes));
    const candidate = { blob, width, height, quality: usedQuality };
    if (!smallest || blob.size < smallest.blob.size) smallest = candidate;
    return candidate;
  }

  // First encode at full size. If the browser refuses a canvas this large,
  // retry at the largest size every browser supports and say so.
  let first: Candidate;
  try {
    first = await encodeAt(1, maxQuality);
  } catch (error) {
    const pixels = sourceWidth * sourceHeight;
    if (error instanceof UnsupportedOutputError || pixels <= SAFE_CANVAS_PIXELS) throw error;
    baseScale = Math.sqrt(SAFE_CANVAS_PIXELS / pixels);
    downscaledForDevice = true;
    first = await encodeAt(1, maxQuality);
  }

  const finish = (candidate: Candidate, targetMet: boolean | null): CompressOutcome => {
    onProgress(1);
    const full = dimensionsAt(1);
    return {
      ...candidate,
      targetMet,
      resizedForTarget: candidate.width < full.width || candidate.height < full.height,
      downscaledForDevice,
    };
  };

  if (target === null) return finish(first, null);
  if (first.blob.size <= target) return finish(first, true);

  const fits = (candidate: Candidate) => candidate.blob.size <= target;

  /** Best (highest quality) candidate at this scale that fits, or null. */
  async function fitAtScale(scale: number, known?: Candidate): Promise<Candidate | null> {
    const atMax = known ?? (await encodeAt(scale, maxQuality));
    if (fits(atMax)) return atMax;
    if (!lossy) return null;

    const atMin = await encodeAt(scale, MIN_QUALITY);
    if (!fits(atMin)) return null;

    let best = atMin;
    let low = MIN_QUALITY;
    let high = maxQuality;
    for (let step = 0; step < QUALITY_SEARCH_STEPS; step += 1) {
      const mid = (low + high) / 2;
      const candidate = await encodeAt(scale, mid);
      if (fits(candidate)) {
        best = candidate;
        low = mid;
      } else {
        high = mid;
      }
    }
    return best;
  }

  const atFullSize = await fitAtScale(1, first);
  if (atFullSize) return finish(atFullSize, true);

  if (!settings.keepDimensions) {
    // Find the largest scale at which the lowest quality fits, then search
    // quality again at that scale.
    const shortestEdge = Math.min(sourceWidth, sourceHeight) * baseScale;
    const minScale = Math.min(1, MIN_EDGE_PX / shortestEdge);
    const floorQuality = lossy ? MIN_QUALITY : 1;

    if (fits(await encodeAt(minScale, floorQuality))) {
      let low = minScale;
      let high = 1;
      for (let step = 0; step < SCALE_SEARCH_STEPS; step += 1) {
        const mid = (low + high) / 2;
        if (fits(await encodeAt(mid, floorQuality))) low = mid;
        else high = mid;
      }
      const resized = await fitAtScale(low);
      if (resized) return finish(resized, true);
    }
  }

  // Not reachable: return the smallest file produced, and report it honestly.
  return finish(smallest ?? first, false);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
