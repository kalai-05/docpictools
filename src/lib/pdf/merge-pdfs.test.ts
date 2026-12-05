import { degrees, PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";

import { inspectPdf, mergePdfs, PdfFileError } from "@/lib/pdf/merge-pdfs";

/** Builds a PDF with one page per [width, height, rotation?]. */
async function makePdf(
  pages: [number, number, number?][],
  options: { useObjectStreams?: boolean } = {},
) {
  const pdf = await PDFDocument.create();
  for (const [width, height, rotation] of pages) {
    const page = pdf.addPage([width, height]);
    page.drawText(`${width}x${height}`, { x: 10, y: 10, size: 10 });
    if (rotation) page.setRotation(degrees(rotation));
  }
  return pdf.save(options);
}

const blob = (bytes: Uint8Array) => new Blob([bytes as Uint8Array<ArrayBuffer>]);

async function pageList(result: { blob: Blob }) {
  const pdf = await PDFDocument.load(new Uint8Array(await result.blob.arrayBuffer()));
  return pdf.getPages().map((page) => {
    const { width, height } = page.getSize();
    const rotation = page.getRotation().angle;
    return `${Math.round(width)}x${Math.round(height)}${rotation ? `@${rotation}` : ""}`;
  });
}

/** Adds an /Encrypt entry to the trailer, which is how a protected PDF is marked. */
async function makeEncryptedPdf() {
  const text = new TextDecoder("latin1").decode(
    await makePdf([[200, 200]], { useObjectStreams: false }),
  );
  const marked = text.replace(/trailer\s*<</, (match) => `${match}\n/Encrypt 1 0 R`);
  expect(marked).not.toBe(text);
  return new Uint8Array([...marked].map((c) => c.charCodeAt(0)));
}

describe("mergePdfs", () => {
  it("joins files in order, keeping every page's size, order and rotation", async () => {
    const a4 = await makePdf([
      [595, 842],
      [420, 595],
    ]);
    const letterLandscape = await makePdf([[792, 612]]);
    const custom = await makePdf([
      [300, 500],
      [310, 500, 90],
      [320, 500],
    ]);
    const result = await mergePdfs([blob(a4), blob(letterLandscape), blob(custom)]);
    expect(result.pageCount).toBe(6);
    expect(result.fileCount).toBe(3);
    expect(result.blob.type).toBe("application/pdf");
    expect(await pageList(result)).toEqual([
      "595x842",
      "420x595",
      "792x612",
      "300x500",
      "310x500@90",
      "320x500",
    ]);
  });

  it("changing the file order changes the page order", async () => {
    const one = await makePdf([[100, 100]]);
    const two = await makePdf([
      [200, 200],
      [210, 210],
    ]);
    expect(await pageList(await mergePdfs([blob(two), blob(one)]))).toEqual([
      "200x200",
      "210x210",
      "100x100",
    ]);
  });

  it("can merge the same file twice", async () => {
    const one = await makePdf([[100, 150]]);
    expect(await pageList(await mergePdfs([blob(one), blob(one)]))).toEqual(["100x150", "100x150"]);
  });

  it("marks the result as made by DocPicTools", async () => {
    const result = await mergePdfs([blob(await makePdf([[100, 100]]))]);
    const pdf = await PDFDocument.load(new Uint8Array(await result.blob.arrayBuffer()), {
      updateMetadata: false,
    });
    expect(pdf.getProducer()).toBe("DocPicTools");
    expect(pdf.getTitle()).toBe("Merged PDF");
  });

  it("names the file that isn't a PDF", async () => {
    const good = blob(await makePdf([[100, 100]]));
    const text = blob(new TextEncoder().encode("Just a text file renamed to .pdf"));
    await expect(mergePdfs([good, text])).rejects.toEqual(new PdfFileError("not-pdf", 1));
  });

  it("refuses password-protected PDFs", async () => {
    const good = blob(await makePdf([[100, 100]]));
    await expect(mergePdfs([good, good, blob(await makeEncryptedPdf())])).rejects.toEqual(
      new PdfFileError("encrypted", 2),
    );
  });

  it("refuses damaged PDFs", async () => {
    const garbage = new TextEncoder().encode(`%PDF-1.7\n${"x".repeat(500)}\n%%EOF`);
    await expect(mergePdfs([blob(garbage)])).rejects.toBeInstanceOf(PdfFileError);
    await expect(mergePdfs([blob(garbage)])).rejects.toMatchObject({ index: 0 });
    const error = (await mergePdfs([blob(garbage)]).catch(
      (caught: unknown) => caught,
    )) as PdfFileError;
    expect(["damaged", "no-pages"]).toContain(error.code);
  });

  it("reports progress up to 100%", async () => {
    const progress: number[] = [];
    const one = blob(await makePdf([[100, 100]]));
    await mergePdfs([one, one], (value) => progress.push(value));
    expect(progress).toEqual([0.45, 0.9, 1]);
  });
});

describe("inspectPdf", () => {
  it("counts pages and notices mixed sizes, allowing for rotation", async () => {
    expect(
      await inspectPdf(
        blob(
          await makePdf([
            [595, 842],
            [595, 842],
          ]),
        ),
      ),
    ).toEqual({
      pageCount: 2,
      firstPage: { width: 595, height: 842 },
      mixedSizes: false,
    });
    const mixed = await inspectPdf(
      blob(
        await makePdf([
          [842, 595, 90],
          [595, 842],
        ]),
      ),
    );
    // The first page is landscape but rotated, so it displays as portrait, like the second.
    expect(mixed).toEqual({
      pageCount: 2,
      firstPage: { width: 595, height: 842 },
      mixedSizes: false,
    });
    expect(
      (
        await inspectPdf(
          blob(
            await makePdf([
              [100, 100],
              [200, 100],
            ]),
          ),
        )
      ).mixedSizes,
    ).toBe(true);
  });

  it("rejects encrypted and non-PDF files", async () => {
    await expect(inspectPdf(blob(await makeEncryptedPdf()))).rejects.toMatchObject({
      code: "encrypted",
    });
    await expect(inspectPdf(blob(new Uint8Array([1, 2, 3])))).rejects.toMatchObject({
      code: "not-pdf",
    });
  });
});
