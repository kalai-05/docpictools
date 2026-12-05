import { describe, expect, it } from "vitest";

import {
  aspectDiffers,
  computeLayout,
  heightForWidth,
  MAX_OUTPUT_EDGE,
  validateDimensions,
  widthForHeight,
} from "@/lib/image/resize-core";

describe("validateDimensions", () => {
  it("accepts whole numbers within limits", () => {
    expect(validateDimensions("1080", " 720 ")).toEqual({ ok: true, width: 1080, height: 720 });
    expect(validateDimensions("1", "1")).toMatchObject({ ok: true });
  });

  it.each([
    ["", "100", "width", "Enter a width"],
    ["100", "", "height", "Enter a height"],
    ["12.5", "100", "width", "whole number"],
    ["-5", "100", "width", "whole number"],
    ["abc", "100", "width", "whole number"],
    ["0", "100", "width", "at least 1"],
    [String(MAX_OUTPUT_EDGE + 1), "100", "width", "at most 10,000"],
  ] as const)("rejects width=%j height=%j", (w, h, field, message) => {
    const result = validateDimensions(w, h);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[field]).toContain(message);
  });

  it("rejects sizes above the safe pixel area, with an example", () => {
    const result = validateDimensions("5000", "5000");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.total).toContain("25.0 megapixels");
      expect(result.errors.total).toContain("4096 × 4096");
    }
    expect(validateDimensions("4096", "4096").ok).toBe(true);
  });
});

describe("aspect ratio helpers", () => {
  it("keeps proportions and never returns 0", () => {
    expect(heightForWidth(1200, 4000, 3000)).toBe(900);
    expect(widthForHeight(900, 4000, 3000)).toBe(1200);
    expect(heightForWidth(1, 4000, 10)).toBe(1);
  });

  it("detects a different shape beyond 1%", () => {
    expect(aspectDiffers(4000, 3000, 1200, 900)).toBe(false);
    expect(aspectDiffers(4000, 3000, 1201, 900)).toBe(false);
    expect(aspectDiffers(4000, 3000, 1080, 1080)).toBe(true);
  });
});

describe("computeLayout", () => {
  it("draws the whole image into the whole canvas when the shape matches", () => {
    for (const fit of ["stretch", "contain", "cover"] as const) {
      expect(computeLayout(4000, 3000, 800, 600, fit)).toEqual({
        source: { x: 0, y: 0, width: 4000, height: 3000 },
        dest: { x: 0, y: 0, width: 800, height: 600 },
      });
    }
  });

  it("stretch fills the canvas with the whole image", () => {
    expect(computeLayout(4000, 3000, 1000, 1000, "stretch")).toEqual({
      source: { x: 0, y: 0, width: 4000, height: 3000 },
      dest: { x: 0, y: 0, width: 1000, height: 1000 },
    });
  });

  it("cover crops the centre to the target shape", () => {
    const { source, dest } = computeLayout(4000, 3000, 1000, 1000, "cover");
    expect(source).toEqual({ x: 500, y: 0, width: 3000, height: 3000 });
    expect(dest).toEqual({ x: 0, y: 0, width: 1000, height: 1000 });
  });

  it("contain fits inside and centres, leaving a border", () => {
    const { source, dest } = computeLayout(4000, 3000, 1000, 1000, "contain");
    expect(source).toEqual({ x: 0, y: 0, width: 4000, height: 3000 });
    expect(dest).toEqual({ x: 0, y: 125, width: 1000, height: 750 });
  });

  it("contain works for portrait targets too", () => {
    const { dest } = computeLayout(1000, 1000, 1080, 1920, "contain");
    expect(dest).toEqual({ x: 0, y: 420, width: 1080, height: 1080 });
  });
});
