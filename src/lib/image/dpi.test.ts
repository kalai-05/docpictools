import { describe, expect, it } from "vitest";

import { readDpi, withDpi } from "@/lib/image/dpi";
import { makeJpeg, makePng } from "@/test/image-fixtures";

describe("withDpi", () => {
  it("sets the JFIF density of a JPEG to dots per inch", () => {
    const jpeg = makeJpeg({ width: 10, height: 10 });
    expect(readDpi(jpeg)).toBeNull(); // the fixture's JFIF says "no units"
    const out = withDpi(jpeg, "image/jpeg", 300);
    expect(out.length).toBe(jpeg.length);
    expect(readDpi(out)).toBe(300);
  });

  it("adds a JFIF header to a JPEG without one", () => {
    const bare = new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 0x00, 0x02, 0xff, 0xd9]);
    const out = withDpi(bare, "image/jpeg", 600);
    expect(readDpi(out)).toBe(600);
    expect([...out.subarray(-6)]).toEqual([0xff, 0xdb, 0x00, 0x02, 0xff, 0xd9]);
  });

  it("adds a pHYs chunk after IHDR in a PNG, replacing any existing one", () => {
    const png = makePng(4, 4);
    expect(readDpi(png)).toBeNull();
    const once = withDpi(png, "image/png", 300);
    expect(readDpi(once)).toBe(300);
    expect(once.length).toBe(png.length + 21);
    // IHDR ends at byte 33; pHYs follows.
    expect(String.fromCharCode(...once.subarray(37, 41))).toBe("pHYs");
    const twice = withDpi(once, "image/png", 600);
    expect(readDpi(twice)).toBe(600);
    expect(twice.length).toBe(once.length);
  });

  it("refuses other data", () => {
    expect(() => withDpi(new Uint8Array([1, 2, 3]), "image/png", 300)).toThrow();
  });
});
