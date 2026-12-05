import { describe, expect, it } from "vitest";

import { orientedSize, readImageHeader } from "@/lib/image/image-header";
import { makeJpeg, makePng, makeWebp } from "@/test/image-fixtures";

describe("readImageHeader", () => {
  it("reads a JPEG's size, channels and default orientation", () => {
    expect(readImageHeader(makeJpeg({ width: 640, height: 480 }))).toEqual({
      format: "jpeg",
      width: 640,
      height: 480,
      orientation: 1,
      components: 3,
      pdfCompatible: true,
    });
  });

  it("reads the EXIF orientation in both byte orders", () => {
    for (const littleEndian of [false, true]) {
      for (const orientation of [1, 3, 6, 8]) {
        const header = readImageHeader(
          makeJpeg({ width: 400, height: 300, orientation, littleEndian }),
        );
        expect(header?.orientation, `${orientation} ${littleEndian}`).toBe(orientation);
      }
    }
  });

  it("flags JPEG variants a PDF can't hold as they are", () => {
    expect(readImageHeader(makeJpeg({ width: 10, height: 10, sof: 0xc2 }))?.pdfCompatible).toBe(
      true,
    );
    // Arithmetic coding.
    expect(readImageHeader(makeJpeg({ width: 10, height: 10, sof: 0xc9 }))?.pdfCompatible).toBe(
      false,
    );
    expect(readImageHeader(makeJpeg({ width: 10, height: 10, components: 1 }))?.components).toBe(1);
  });

  it("reads PNG size", () => {
    expect(readImageHeader(makePng(321, 123))).toEqual({
      format: "png",
      width: 321,
      height: 123,
      orientation: 1,
    });
  });

  it("reads each kind of WebP and whether it may be transparent", () => {
    expect(readImageHeader(makeWebp("lossy", 300, 200))).toMatchObject({
      width: 300,
      height: 200,
      hasAlpha: false,
      lossless: false,
    });
    expect(readImageHeader(makeWebp("lossless", 1000, 16383, true))).toMatchObject({
      width: 1000,
      height: 16383,
      hasAlpha: true,
      lossless: true,
    });
    expect(readImageHeader(makeWebp("extended", 5000, 70, true))).toMatchObject({
      width: 5000,
      height: 70,
      hasAlpha: true,
      lossless: false,
    });
  });

  it("identifies the format from the bytes, not the file name", () => {
    expect(readImageHeader(new TextEncoder().encode("not an image at all, just text"))).toBeNull();
    expect(readImageHeader(new Uint8Array())).toBeNull();
    // A truncated JPEG: SOI and the start of a segment only.
    expect(readImageHeader(makeJpeg({ width: 10, height: 10 }).subarray(0, 12))).toBeNull();
    expect(readImageHeader(makePng(10, 10).subarray(0, 20))).toBeNull();
  });
});

describe("orientedSize", () => {
  it("swaps width and height for orientations that turn the image 90°", () => {
    expect(orientedSize({ width: 400, height: 300, orientation: 1 })).toEqual({
      width: 400,
      height: 300,
    });
    expect(orientedSize({ width: 400, height: 300, orientation: 3 })).toEqual({
      width: 400,
      height: 300,
    });
    for (const orientation of [5, 6, 7, 8]) {
      expect(orientedSize({ width: 400, height: 300, orientation })).toEqual({
        width: 300,
        height: 400,
      });
    }
  });
});
