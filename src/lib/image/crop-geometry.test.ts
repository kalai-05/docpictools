import { describe, expect, it } from "vitest";

import {
  clampCrop,
  CROP_MARGIN,
  initialCrop,
  moveCrop,
  reshapeCrop,
  resizeFromCorner,
  visiblePart,
  zoomCrop,
} from "@/lib/image/crop-geometry";

const W = 1000;
const H = 1500;
const aspect = 35 / 45;

describe("crop geometry", () => {
  it("starts with the largest centred frame that fits", () => {
    const crop = initialCrop(W, H, aspect);
    expect(crop.width).toBeCloseTo(1000);
    expect(crop.height).toBeCloseTo(1000 / aspect);
    expect(crop.y + crop.height / 2).toBeCloseTo(H / 2);
    // A wide photo: height is the limit.
    const wide = initialCrop(3000, 1000, aspect);
    expect(wide.height).toBeCloseTo(1000);
    expect(wide.x + wide.width / 2).toBeCloseTo(1500);
  });

  it("keeps the frame inside the photo plus the margin", () => {
    const moved = moveCrop(initialCrop(W, H, aspect), -5000, 5000, W, H, aspect);
    expect(moved.x).toBeCloseTo(-CROP_MARGIN * W);
    expect(moved.y + moved.height).toBeCloseTo(H * (1 + CROP_MARGIN));
  });

  it("keeps the shape when clamping and zooming", () => {
    const crop = clampCrop({ x: 0, y: 0, width: 99999, height: 1 }, W, H, aspect);
    expect(crop.width / crop.height).toBeCloseTo(aspect);
    expect(crop.width).toBeCloseTo(W * (1 + 2 * CROP_MARGIN));
    const zoomed = zoomCrop(initialCrop(W, H, aspect), 400, W, H, aspect);
    expect(zoomed.width).toBeCloseTo(400);
    expect(zoomed.x + zoomed.width / 2).toBeCloseTo(W / 2);
  });

  it("resizing from a corner keeps the opposite corner fixed", () => {
    const start = { x: 200, y: 300, width: 350, height: 450 };
    const se = resizeFromCorner(start, "se", -100, -10, W, H, aspect);
    expect([se.x, se.y]).toEqual([200, 300]);
    expect(se.width / se.height).toBeCloseTo(aspect);
    expect(se.width).toBeLessThan(350);
    const nw = resizeFromCorner(start, "nw", -70, -90, W, H, aspect);
    expect(nw.x + nw.width).toBeCloseTo(550);
    expect(nw.y + nw.height).toBeCloseTo(750);
    expect(nw.width).toBeCloseTo(420);
  });

  it("corner resizing stops at the edge of the allowed area", () => {
    const start = { x: 700, y: 300, width: 350, height: 450 };
    const grown = resizeFromCorner(start, "se", 5000, 5000, W, H, aspect);
    expect(grown.x + grown.width).toBeCloseTo(W * (1 + CROP_MARGIN));
  });

  it("changing the shape keeps the centre", () => {
    const crop = { x: 100, y: 100, width: 350, height: 450 };
    const square = reshapeCrop(crop, 1, W, H);
    expect(square.width).toBeCloseTo(square.height);
    expect(square.x + square.width / 2).toBeCloseTo(275);
    expect(square.y + square.height / 2).toBeCloseTo(325);
  });

  it("finds the part of the frame that is on the photo", () => {
    expect(visiblePart({ x: -100, y: 1400, width: 300, height: 300 }, W, H)).toEqual({
      x: 0,
      y: 1400,
      width: 200,
      height: 100,
    });
    expect(visiblePart({ x: -300, y: 0, width: 200, height: 200 }, W, H)).toBeNull();
  });
});
