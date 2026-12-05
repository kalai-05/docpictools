import { describe, expect, it } from "vitest";

import {
  computePageLayout,
  MAX_PAGE_POINTS,
  mmToPoints,
  orientationMatrix,
  PAGE_SIZES,
  validateMargin,
  type Matrix,
} from "@/lib/pdf/page-layout";

describe("computePageLayout", () => {
  it("fits a portrait image on A4 inside the margins, centred", () => {
    const layout = computePageLayout(1000, 2000, {
      pageSize: "a4",
      orientation: "auto",
      marginMm: 10,
    });
    const margin = mmToPoints(10);
    expect(layout.pageWidth).toBe(PAGE_SIZES.a4.width);
    expect(layout.pageHeight).toBe(PAGE_SIZES.a4.height);
    // Height is the limiting side.
    expect(layout.height).toBeCloseTo(PAGE_SIZES.a4.height - 2 * margin);
    expect(layout.width / layout.height).toBeCloseTo(0.5);
    expect(layout.y).toBeCloseTo(margin);
    expect(layout.x + layout.width / 2).toBeCloseTo(layout.pageWidth / 2);
  });

  it("automatic orientation turns the page for wide images", () => {
    const wide = computePageLayout(3000, 2000, {
      pageSize: "letter",
      orientation: "auto",
      marginMm: 0,
    });
    expect([wide.pageWidth, wide.pageHeight]).toEqual([792, 612]);
    const tall = computePageLayout(2000, 3000, {
      pageSize: "letter",
      orientation: "auto",
      marginMm: 0,
    });
    expect([tall.pageWidth, tall.pageHeight]).toEqual([612, 792]);
  });

  it("a fixed orientation applies to every image", () => {
    const layout = computePageLayout(3000, 2000, {
      pageSize: "a4",
      orientation: "portrait",
      marginMm: 0,
    });
    expect(layout.pageWidth).toBeLessThan(layout.pageHeight);
    // Width-limited: the image spans the full page width.
    expect(layout.width).toBeCloseTo(PAGE_SIZES.a4.width);
    expect(layout.x).toBeCloseTo(0);
  });

  it("“Same as image” sizes the page to the image plus margins", () => {
    const layout = computePageLayout(800, 600, {
      pageSize: "image",
      orientation: "auto",
      marginMm: 5,
    });
    const margin = mmToPoints(5);
    expect(layout.width).toBe(600);
    expect(layout.height).toBe(450);
    expect(layout.pageWidth).toBeCloseTo(600 + 2 * margin);
    expect(layout.x).toBeCloseTo(margin);
  });

  it("keeps very large images within the PDF page size limit", () => {
    const layout = computePageLayout(30_000, 10_000, {
      pageSize: "image",
      orientation: "auto",
      marginMm: 0,
    });
    expect(layout.pageWidth).toBeCloseTo(MAX_PAGE_POINTS);
    expect(layout.width / layout.height).toBeCloseTo(3);
  });
});

/** Where the matrix sends a point of the image's unit square. */
function apply([a, b, c, d, e, f]: Matrix, s: number, t: number): [number, number] {
  return [a * s + c * t + e, b * s + d * t + f];
}

describe("orientationMatrix", () => {
  // Box at (10, 20), 300 wide and 200 tall. Corners in PDF coordinates (y up):
  const topLeft = [10, 220];
  const topRight = [310, 220];
  const bottomLeft = [10, 20];
  const bottomRight = [310, 20];
  // The stored image's top-left pixel is unit-square point (0, 1).
  const storedTopLeft = [0, 1] as const;
  const storedTopRight = [1, 1] as const;

  it.each([
    // orientation, where the stored top-left lands, where the stored top-right lands
    [1, topLeft, topRight],
    [2, topRight, topLeft],
    [3, bottomRight, bottomLeft],
    [4, bottomLeft, bottomRight],
    [5, topLeft, bottomLeft],
    [6, topRight, bottomRight],
    [7, bottomRight, topRight],
    [8, bottomLeft, topLeft],
  ])("orientation %i puts the image the right way up", (orientation, tl, tr) => {
    const matrix = orientationMatrix(orientation, 10, 20, 300, 200);
    expect(apply(matrix, ...storedTopLeft)).toEqual(tl);
    expect(apply(matrix, ...storedTopRight)).toEqual(tr);
  });
});

describe("validateMargin", () => {
  it("accepts millimetres with up to one decimal", () => {
    expect(validateMargin("0")).toEqual({ ok: true, value: 0 });
    expect(validateMargin(" 12.5 ")).toEqual({ ok: true, value: 12.5 });
    expect(validateMargin("7,5")).toEqual({ ok: true, value: 7.5 });
    expect(validateMargin("50")).toEqual({ ok: true, value: 50 });
  });

  it("rejects empty, negative, too precise and too large values", () => {
    for (const raw of ["", "-1", "1.25", "abc", "51"]) {
      expect(validateMargin(raw).ok, raw).toBe(false);
    }
  });
});
