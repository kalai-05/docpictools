import { describe, expect, it } from "vitest";

import {
  convertedFileName,
  inspectImage,
  needsWholeFile,
  sniffFormat,
} from "@/lib/image/convert-core";
import { makeJpeg, makePng, makeWebp } from "@/test/image-fixtures";

const bytes = (...parts: (number[] | string)[]) =>
  new Uint8Array(
    parts.flatMap((part) =>
      typeof part === "string" ? [...part].map((c) => c.charCodeAt(0)) : part,
    ),
  );

/** A GIF with the given frames; each frame may have a transparent colour. */
function makeGif(frames: { transparent: boolean }[], globalTable = true): Uint8Array {
  const table = globalTable ? new Array(6).fill(0) : []; // 2 colours × RGB
  const parts: (number[] | string)[] = [
    "GIF89a",
    [2, 0, 2, 0, globalTable ? 0x80 : 0, 0, 0],
    table,
    // Application extension (looping), to check unknown extensions are skipped.
    [0x21, 0xff, 11],
    "NETSCAPE2.0",
    [3, 1, 0, 0, 0],
  ];
  for (const frame of frames) {
    parts.push([0x21, 0xf9, 4, frame.transparent ? 0x01 : 0, 0, 0, 0, 0]);
    // Image descriptor with a local colour table, then LZW data in sub-blocks.
    parts.push([0x2c, 0, 0, 0, 0, 2, 0, 2, 0, 0x80], new Array(6).fill(0), [2, 2, 0x44, 0x01, 0]);
  }
  parts.push([0x3b]);
  return bytes(...parts);
}

function makeBmp(bitCount: number): Uint8Array {
  const header = new Uint8Array(54);
  header.set([0x42, 0x4d]);
  header[14] = 40;
  header[28] = bitCount;
  return header;
}

function makeAvif(brands: string[], alpha = false): Uint8Array {
  const ftypSize = 16 + brands.length * 4;
  const ftyp = bytes([0, 0, 0, ftypSize], "ftyp", brands[0]!, [0, 0, 0, 0], ...brands);
  const meta = alpha ? bytes("....auxCurn:mpeg:mpegB:cicp:systems:auxiliary:alpha") : bytes("meta");
  return new Uint8Array([...ftyp, ...meta]);
}

describe("sniffFormat", () => {
  it("detects each supported format from its signature", () => {
    expect(sniffFormat(makeJpeg({ width: 2, height: 2 }))).toBe("jpeg");
    expect(sniffFormat(makePng(2, 2))).toBe("png");
    expect(sniffFormat(makeWebp("lossy", 2, 2))).toBe("webp");
    expect(sniffFormat(makeGif([{ transparent: false }]))).toBe("gif");
    expect(sniffFormat(makeBmp(24))).toBe("bmp");
    expect(sniffFormat(makeAvif(["avif", "mif1"]))).toBe("avif");
    expect(sniffFormat(makeAvif(["mif1", "avis"]))).toBe("avif");
  });

  it("rejects other files, including HEIC", () => {
    expect(sniffFormat(makeAvif(["heic", "mif1"]))).toBeNull();
    expect(sniffFormat(bytes("%PDF-1.7 ..........................."))).toBeNull();
    expect(sniffFormat(new Uint8Array())).toBeNull();
    expect(sniffFormat(bytes("GIF8"))).toBeNull();
  });

  it("knows GIF must be read in full", () => {
    expect(needsWholeFile(makeGif([{ transparent: false }]))).toBe(true);
    expect(needsWholeFile(makePng(2, 2))).toBe(false);
  });
});

describe("inspectImage", () => {
  it("JPEG is never animated or transparent", () => {
    expect(inspectImage(makeJpeg({ width: 2, height: 2 }))).toEqual({
      format: "jpeg",
      animated: false,
      mayBeTransparent: false,
    });
  });

  it("PNG transparency from colour type or tRNS, and APNG animation", () => {
    expect(inspectImage(makePng(2, 2))?.mayBeTransparent).toBe(false);
    expect(inspectImage(makePng(2, 2, [255, 0, 0, 128]))?.mayBeTransparent).toBe(true);

    const png = makePng(2, 2);
    const insert = (type: string, data: number[]) => {
      const chunk = bytes([0, 0, 0, data.length], type, data, [0, 0, 0, 0]);
      // After the 8-byte signature and the 25-byte IHDR chunk.
      return new Uint8Array([...png.subarray(0, 33), ...chunk, ...png.subarray(33)]);
    };
    expect(inspectImage(insert("tRNS", [0, 0, 0, 0, 0, 0]))?.mayBeTransparent).toBe(true);
    expect(inspectImage(insert("acTL", [0, 0, 0, 3, 0, 0, 0, 0]))?.animated).toBe(true);
    expect(inspectImage(insert("acTL", [0, 0, 0, 1, 0, 0, 0, 0]))?.animated).toBe(false);
  });

  it("WebP alpha and animation flags", () => {
    expect(inspectImage(makeWebp("lossy", 2, 2))).toMatchObject({ mayBeTransparent: false });
    expect(inspectImage(makeWebp("lossless", 2, 2, true))?.mayBeTransparent).toBe(true);
    expect(inspectImage(makeWebp("lossless", 2, 2, false))?.mayBeTransparent).toBe(false);
    expect(inspectImage(makeWebp("extended", 2, 2, true))?.mayBeTransparent).toBe(true);
    const animated = makeWebp("extended", 2, 2);
    animated[20] = 0x02;
    expect(inspectImage(animated)).toMatchObject({ animated: true, mayBeTransparent: false });
  });

  it("GIF frames and transparent colour", () => {
    expect(inspectImage(makeGif([{ transparent: false }]))).toMatchObject({
      animated: false,
      mayBeTransparent: false,
    });
    expect(inspectImage(makeGif([{ transparent: false }, { transparent: false }]))).toMatchObject({
      animated: true,
    });
    expect(inspectImage(makeGif([{ transparent: true }], false))?.mayBeTransparent).toBe(true);
  });

  it("a truncated GIF is still recognised", () => {
    const gif = makeGif([{ transparent: false }, { transparent: false }]);
    expect(inspectImage(gif.subarray(0, 40))?.format).toBe("gif");
  });

  it("32-bit BMP may be transparent", () => {
    expect(inspectImage(makeBmp(24))?.mayBeTransparent).toBe(false);
    expect(inspectImage(makeBmp(32))?.mayBeTransparent).toBe(true);
  });

  it("AVIF alpha and animation", () => {
    expect(inspectImage(makeAvif(["avif"]))).toMatchObject({
      animated: false,
      mayBeTransparent: false,
    });
    expect(inspectImage(makeAvif(["avif"], true))?.mayBeTransparent).toBe(true);
    const apple = new Uint8Array([
      ...makeAvif(["avif"]),
      ...[..."auxC\0\0\0\0urn:mpeg:hevc:2015:auxid:1"].map((c) => c.charCodeAt(0)),
    ]);
    expect(inspectImage(apple)?.mayBeTransparent).toBe(true);
    expect(inspectImage(makeAvif(["avis", "avif"]))?.animated).toBe(true);
  });
});

describe("convertedFileName", () => {
  it("swaps the extension and numbers duplicates", () => {
    const taken = new Set<string>();
    expect(convertedFileName("photo.png", "jpg", taken)).toBe("photo.jpg");
    expect(convertedFileName("photo.webp", "jpg", taken)).toBe("photo (2).jpg");
    expect(convertedFileName("PHOTO.gif", "jpg", taken)).toBe("PHOTO (3).jpg");
    expect(convertedFileName("archive.tar.bmp", "png", taken)).toBe("archive.tar.png");
    expect(convertedFileName("noextension", "webp", taken)).toBe("noextension.webp");
    expect(convertedFileName(".png", "jpg", taken)).toBe(".png.jpg");
  });
});
