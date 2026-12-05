import { describe, expect, it } from "vitest";

import { resolvePhotoSize, toPixels } from "@/lib/image/photo-size";

describe("resolvePhotoSize", () => {
  it("converts millimetres and inches at the chosen resolution", () => {
    expect(resolvePhotoSize({ unit: "mm", width: "35", height: "45", dpi: "300" })).toEqual({
      ok: true,
      size: { widthPx: 413, heightPx: 531, dpi: 300 },
    });
    expect(resolvePhotoSize({ unit: "in", width: "2", height: "2", dpi: "300" })).toEqual({
      ok: true,
      size: { widthPx: 600, heightPx: 600, dpi: 300 },
    });
    expect(resolvePhotoSize({ unit: "mm", width: "35,5", height: "45", dpi: "600" })).toMatchObject(
      {
        ok: true,
        size: { widthPx: 839 },
      },
    );
  });

  it("uses pixels as they are, with no print resolution", () => {
    expect(resolvePhotoSize({ unit: "px", width: "600", height: "800", dpi: "" })).toEqual({
      ok: true,
      size: { widthPx: 600, heightPx: 800, dpi: null },
    });
  });

  it("explains invalid values", () => {
    const check = resolvePhotoSize({ unit: "mm", width: "5", height: "abc", dpi: "20" });
    expect(check).toMatchObject({
      ok: false,
      errors: {
        width: "Width must be from 10 mm to 300 mm, with up to 1 decimal place.",
        height: expect.stringContaining("Height must be"),
        dpi: "Resolution must be a whole number from 72 to 1200 dpi.",
      },
    });
    expect(resolvePhotoSize({ unit: "px", width: "600.5", height: "600", dpi: "" })).toMatchObject({
      ok: false,
      errors: { width: expect.stringContaining("whole number of pixels") },
    });
  });

  it("rejects output that is too large", () => {
    expect(
      resolvePhotoSize({ unit: "mm", width: "300", height: "300", dpi: "1200" }),
    ).toMatchObject({
      ok: false,
      errors: { total: expect.stringContaining("14173 × 14173 px") },
    });
  });

  it("toPixels rounds to whole pixels", () => {
    expect(toPixels(45, "mm", 300)).toBe(531);
    expect(toPixels(1.5, "in", 200)).toBe(300);
  });
});
