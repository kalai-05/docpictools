import { describe, expect, it } from "vitest";

import {
  compressImageData,
  MIN_QUALITY,
  SAFE_CANVAS_PIXELS,
  UnsupportedOutputError,
  type CompressSettings,
  type Encoder,
  type OutputMimeType,
} from "@/lib/image/compress-core";

/**
 * Fake encoder: size grows with pixel count and quality, like a real codec.
 * PNG ignores quality. Records every call for assertions.
 */
function fakeEncoder(type: OutputMimeType, bytesPerPixel = 0.5) {
  const calls: { width: number; height: number; quality: number | undefined }[] = [];
  const encode: Encoder = async (width, height, quality) => {
    calls.push({ width, height, quality });
    const factor = type === "image/png" ? 1 : 0.1 + (quality ?? 1);
    return new Blob([new Uint8Array(Math.round(width * height * bytesPerPixel * factor))], {
      type,
    });
  };
  return { encode, calls };
}

const settings = (overrides: Partial<CompressSettings> = {}): CompressSettings => ({
  outputType: "image/jpeg",
  quality: 0.8,
  targetBytes: null,
  keepDimensions: false,
  ...overrides,
});

describe("compressImageData: quality mode", () => {
  it("encodes once at the chosen quality and full size", async () => {
    const { encode, calls } = fakeEncoder("image/jpeg");
    const result = await compressImageData(1000, 800, settings({ quality: 0.7 }), encode);
    expect(calls).toEqual([{ width: 1000, height: 800, quality: 0.7 }]);
    expect(result).toMatchObject({ width: 1000, height: 800, quality: 0.7, targetMet: null });
    expect(result.resizedForTarget).toBe(false);
  });

  it("passes no quality for PNG and reports quality as null", async () => {
    const { encode, calls } = fakeEncoder("image/png");
    const result = await compressImageData(100, 100, settings({ outputType: "image/png" }), encode);
    expect(calls[0]?.quality).toBeUndefined();
    expect(result.quality).toBeNull();
  });

  it("reports progress ending at 1", async () => {
    const { encode } = fakeEncoder("image/jpeg");
    const progress: number[] = [];
    await compressImageData(100, 100, settings(), encode, (value) => progress.push(value));
    expect(progress.at(-1)).toBe(1);
    expect(progress.every((value, i) => i === 0 || value >= (progress[i - 1] ?? 0))).toBe(true);
  });
});

describe("compressImageData: target size mode", () => {
  // Full size 1000x1000 at quality q => 500,000 * (0.1 + q) bytes.

  it("stops after one encode when the first attempt already fits", async () => {
    const { encode, calls } = fakeEncoder("image/jpeg");
    const result = await compressImageData(
      1000,
      1000,
      settings({ targetBytes: 1_000_000 }),
      encode,
    );
    expect(calls).toHaveLength(1);
    expect(result.targetMet).toBe(true);
  });

  it("finds a quality whose measured size is at or below the target, keeping dimensions", async () => {
    const { encode } = fakeEncoder("image/jpeg");
    const target = 300_000; // needs q <= 0.5
    const result = await compressImageData(1000, 1000, settings({ targetBytes: target }), encode);
    expect(result.targetMet).toBe(true);
    expect(result.blob.size).toBeLessThanOrEqual(target);
    expect(result.width).toBe(1000);
    expect(result.quality).toBeGreaterThan(0.4); // close to the best possible 0.5
    expect(result.quality).toBeLessThanOrEqual(0.5);
    expect(result.resizedForTarget).toBe(false);
  });

  it("reduces dimensions when quality alone can't reach the target", async () => {
    const { encode } = fakeEncoder("image/jpeg");
    const target = 20_000; // below the 75,000 bytes of full size at MIN_QUALITY
    const result = await compressImageData(1000, 1000, settings({ targetBytes: target }), encode);
    expect(result.targetMet).toBe(true);
    expect(result.blob.size).toBeLessThanOrEqual(target);
    expect(result.width).toBeLessThan(1000);
    expect(result.resizedForTarget).toBe(true);
  });

  it("never resizes with keepDimensions, and reports an unreachable target honestly", async () => {
    const { encode, calls } = fakeEncoder("image/jpeg");
    const target = 20_000;
    const result = await compressImageData(
      1000,
      1000,
      settings({ targetBytes: target, keepDimensions: true }),
      encode,
    );
    expect(calls.every((call) => call.width === 1000 && call.height === 1000)).toBe(true);
    expect(result.targetMet).toBe(false);
    expect(result.blob.size).toBeGreaterThan(target);
    // It returns the smallest file it produced (lowest quality).
    expect(result.quality).toBe(MIN_QUALITY);
  });

  it("reports failure when even the smallest allowed size is above the target", async () => {
    const { encode } = fakeEncoder("image/jpeg", 50);
    const result = await compressImageData(1000, 1000, settings({ targetBytes: 10 }), encode);
    expect(result.targetMet).toBe(false);
    expect(result.blob.size).toBeGreaterThan(10);
  });

  it("reaches a PNG target only by resizing, never by quality", async () => {
    const { encode, calls } = fakeEncoder("image/png");
    const target = 100_000; // full size PNG is 500,000 bytes
    const result = await compressImageData(
      1000,
      1000,
      settings({ outputType: "image/png", targetBytes: target }),
      encode,
    );
    expect(calls.every((call) => call.quality === undefined)).toBe(true);
    expect(result.targetMet).toBe(true);
    expect(result.blob.size).toBeLessThanOrEqual(target);
    expect(result.resizedForTarget).toBe(true);
  });

  it("keeps the number of encodes bounded", async () => {
    const { encode, calls } = fakeEncoder("image/jpeg");
    await compressImageData(4000, 3000, settings({ targetBytes: 5_000 }), encode);
    expect(calls.length).toBeLessThanOrEqual(25);
  });
});

describe("compressImageData: errors and device limits", () => {
  it("retries at the safe canvas size when a huge canvas fails", async () => {
    const { encode: inner, calls } = fakeEncoder("image/jpeg");
    const encode: Encoder = async (w, h, q) => {
      if (w * h > SAFE_CANVAS_PIXELS) throw new Error("canvas-unavailable");
      return inner(w, h, q);
    };
    const result = await compressImageData(6000, 5000, settings(), encode);
    expect(result.downscaledForDevice).toBe(true);
    expect(result.width * result.height).toBeLessThanOrEqual(SAFE_CANVAS_PIXELS);
    expect(calls).toHaveLength(1);
  });

  it("does not retry when the format itself is unsupported", async () => {
    const encode: Encoder = async () => {
      throw new UnsupportedOutputError("image/webp");
    };
    await expect(
      compressImageData(6000, 5000, settings({ outputType: "image/webp" }), encode),
    ).rejects.toBeInstanceOf(UnsupportedOutputError);
  });

  it("rethrows failures on images within the safe size", async () => {
    const encode: Encoder = async () => {
      throw new Error("encode-failed");
    };
    await expect(compressImageData(100, 100, settings(), encode)).rejects.toThrow("encode-failed");
  });
});
