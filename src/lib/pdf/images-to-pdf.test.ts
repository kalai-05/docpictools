import { PDFDict, PDFDocument, PDFName, type PDFRawStream } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";

import { MAX_SOURCE_PIXELS } from "@/lib/image/worker-protocol";
import { buildImagesPdf, PdfImageError, type ImagesToPdfSettings } from "@/lib/pdf/images-to-pdf";
import { makeJpeg, makePng, makeWebp } from "@/test/image-fixtures";

const settings: ImagesToPdfSettings = {
  pageSize: "image",
  orientation: "auto",
  marginMm: 0,
  title: "Test",
};

const blob = (bytes: Uint8Array) => new Blob([bytes as Uint8Array<ArrayBuffer>]);

/** Fails the test if conversion is used. */
const noConvert = vi.fn(async () => {
  throw new Error("convert should not be called");
});

/** The Width and Height of the image drawn on each page, in page order. */
async function imageSizes(bytes: Uint8Array): Promise<[number, number][]> {
  const pdf = await PDFDocument.load(bytes);
  return pdf.getPages().map((page) => {
    const xObjects = page.node.Resources()!.lookup(PDFName.of("XObject"), PDFDict);
    const [ref] = xObjects.values();
    const image = pdf.context.lookup(ref) as PDFRawStream;
    const dict = image.dict;
    return [
      Number(dict.get(PDFName.of("Width"))!.toString()),
      Number(dict.get(PDFName.of("Height"))!.toString()),
    ];
  });
}

async function pdfBytes(outcome: { blob: Blob }): Promise<Uint8Array> {
  return new Uint8Array(await outcome.blob.arrayBuffer());
}

describe("buildImagesPdf", () => {
  it("creates one page per image, in the given order", async () => {
    const files = [
      blob(makeJpeg({ width: 400, height: 300 })),
      blob(makePng(200, 100)),
      blob(makeJpeg({ width: 120, height: 240 })),
    ];
    const outcome = await buildImagesPdf(files, settings, noConvert);
    expect(outcome.pageCount).toBe(3);
    expect(outcome.convertedCount).toBe(0);
    expect(outcome.blob.type).toBe("application/pdf");

    const bytes = await pdfBytes(outcome);
    expect(new TextDecoder().decode(bytes.subarray(0, 5))).toBe("%PDF-");
    expect(await imageSizes(bytes)).toEqual([
      [400, 300],
      [200, 100],
      [120, 240],
    ]);
    // updateMetadata: false, or loading would overwrite the producer.
    const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
    expect(pdf.getPages().map((page) => [page.getWidth(), page.getHeight()])).toEqual([
      [300, 225],
      [150, 75],
      [90, 180],
    ]);
    expect(pdf.getTitle()).toBe("Test");
    expect(pdf.getProducer()).toBe("DocPicTools");
  });

  it("reordering the input reorders the pages", async () => {
    const a = blob(makeJpeg({ width: 100, height: 50 }));
    const b = blob(makePng(60, 60));
    const first = await imageSizes(
      await pdfBytes(await buildImagesPdf([a, b], settings, noConvert)),
    );
    const second = await imageSizes(
      await pdfBytes(await buildImagesPdf([b, a], settings, noConvert)),
    );
    expect(first).toEqual([
      [100, 50],
      [60, 60],
    ]);
    expect(second).toEqual([
      [60, 60],
      [100, 50],
    ]);
  });

  it("keeps the JPEG data unchanged and turns the page for a rotated photo", async () => {
    const jpeg = makeJpeg({ width: 400, height: 300, orientation: 6 });
    const outcome = await buildImagesPdf([blob(jpeg)], settings, noConvert);
    const pdf = await PDFDocument.load(await pdfBytes(outcome));
    const [page] = pdf.getPages();
    // Stored 400 × 300, shown 300 × 400.
    expect([page!.getWidth(), page!.getHeight()]).toEqual([225, 300]);
    expect(await imageSizes(await pdfBytes(outcome))).toEqual([[400, 300]]);
    expect(outcome.convertedCount).toBe(0);
  });

  it("uses A4 pages when asked", async () => {
    const outcome = await buildImagesPdf(
      [blob(makeJpeg({ width: 4000, height: 3000 })), blob(makePng(30, 40))],
      { ...settings, pageSize: "a4", marginMm: 10 },
      noConvert,
    );
    const pdf = await PDFDocument.load(await pdfBytes(outcome));
    expect(pdf.getPages().map((page) => [page.getWidth(), page.getHeight()])).toEqual([
      [841.89, 595.28],
      [595.28, 841.89],
    ]);
  });

  it("converts WebP: transparent to PNG, opaque to JPEG", async () => {
    const convert = vi.fn(async (_file: Blob, type: "image/jpeg" | "image/png") => ({
      bytes: type === "image/png" ? makePng(50, 40) : makeJpeg({ width: 50, height: 40 }),
      downscaled: false,
    }));
    const outcome = await buildImagesPdf(
      [
        blob(makeWebp("extended", 50, 40, true)),
        blob(makeWebp("lossy", 50, 40)),
        blob(makeWebp("lossless", 50, 40)),
      ],
      settings,
      convert,
    );
    expect(convert.mock.calls.map((call) => call[1])).toEqual([
      "image/png",
      "image/jpeg",
      "image/png",
    ]);
    expect(outcome.convertedCount).toBe(3);
    expect(outcome.pageCount).toBe(3);
  });

  it("names the image that isn't valid", async () => {
    const files = [
      blob(makePng(10, 10)),
      new Blob([new TextEncoder().encode("this is a text file renamed to .jpg")]),
    ];
    await expect(buildImagesPdf(files, settings, noConvert)).rejects.toEqual(
      new PdfImageError("decode-failed", 1),
    );
  });

  it("rejects images with too many pixels before decoding them", async () => {
    const side = Math.ceil(Math.sqrt(MAX_SOURCE_PIXELS)) + 1;
    const files = [blob(makeJpeg({ width: side, height: side }))];
    await expect(buildImagesPdf(files, settings, noConvert)).rejects.toMatchObject({
      code: "too-large",
      index: 0,
    });
  });

  it("reports progress up to 100%", async () => {
    const progress: number[] = [];
    await buildImagesPdf(
      [blob(makePng(10, 10)), blob(makePng(20, 10))],
      settings,
      noConvert,
      (value) => progress.push(value),
    );
    expect(progress).toEqual([0.45, 0.9, 1]);
  });
});
