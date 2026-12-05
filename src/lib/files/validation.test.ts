import { describe, expect, it } from "vitest";

import { formatBytes, validateFile } from "@/lib/files/validation";

describe("formatBytes", () => {
  it("formats with sensible precision", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(25 * 1024 * 1024)).toBe("25 MB");
    expect(formatBytes(2.44 * 1024 * 1024)).toBe("2.4 MB");
    expect(formatBytes(-1)).toBe("0 B");
  });
});

describe("validateFile", () => {
  const file = (name: string, type: string, size = 10) =>
    new File([new Uint8Array(size)], name, { type });

  it("accepts JPEG, PNG and WebP", () => {
    for (const [name, type] of [
      ["a.jpg", "image/jpeg"],
      ["a.png", "image/png"],
      ["a.webp", "image/webp"],
    ] as const) {
      expect(validateFile(file(name, type), "image").ok).toBe(true);
    }
  });

  it("the converter also accepts GIF, BMP and AVIF, but not HEIC", () => {
    for (const [name, type] of [
      ["a.gif", "image/gif"],
      ["a.bmp", "image/bmp"],
      ["a.avif", "image/avif"],
      ["a.avif", ""],
      ["a.jfif", ""],
    ] as const) {
      expect(validateFile(file(name, type), "convertible").ok).toBe(true);
    }
    expect(validateFile(file("a.gif", "image/gif"), "image").ok).toBe(false);
    expect(validateFile(file("a.heic", "image/heic"), "convertible").ok).toBe(false);
    expect(validateFile(file("a.heic", ""), "convertible").ok).toBe(false);
  });

  it("falls back to the extension when the browser reports no type", () => {
    expect(validateFile(file("photo.JPEG", ""), "image").ok).toBe(true);
    expect(validateFile(file("notes.txt", ""), "image").ok).toBe(false);
  });

  it("rejects other types, empty files and oversized files with clear messages", () => {
    expect(validateFile(file("a.gif", "image/gif"), "image")).toMatchObject({
      ok: false,
      error: expect.stringContaining("isn't supported"),
    });
    expect(validateFile(file("a.jpg", "image/jpeg", 0), "image")).toMatchObject({
      ok: false,
      error: expect.stringContaining("empty"),
    });
    expect(validateFile(file("a.jpg", "image/jpeg", 2048), "image", 1024)).toMatchObject({
      ok: false,
      error: expect.stringContaining("too large"),
    });
  });
});
