import { degrees, PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";

import { PdfFileError } from "@/lib/pdf/merge-pdfs";
import { readPdfPages, splitPdf } from "@/lib/pdf/split-pdf";

/** A PDF whose page n is (100 + n) × 200, so pages can be told apart by width. */
async function numberedPdf(count: number, rotatePage?: number) {
  const pdf = await PDFDocument.create();
  for (let page = 1; page <= count; page += 1) {
    const added = pdf.addPage([100 + page, 200]);
    if (page === rotatePage) added.setRotation(degrees(90));
  }
  return new Blob([(await pdf.save()) as Uint8Array<ArrayBuffer>]);
}

async function pagesOf(blob: Blob) {
  const pdf = await PDFDocument.load(new Uint8Array(await blob.arrayBuffer()));
  return pdf.getPages().map((page) => {
    const n = Math.round(page.getWidth()) - 100;
    return page.getRotation().angle ? `${n}@${page.getRotation().angle}` : `${n}`;
  });
}

describe("splitPdf", () => {
  it("creates one file per part with the right pages in order", async () => {
    const file = await numberedPdf(6, 4);
    const outcome = await splitPdf(
      file,
      [
        { pages: [1, 2], fileName: "a.pdf" },
        { pages: [3, 4, 5], fileName: "b.pdf" },
        { pages: [6], fileName: "c.pdf" },
      ],
      "parts.zip",
    );
    expect(outcome.files.map((f) => [f.fileName, f.pageCount])).toEqual([
      ["a.pdf", 2],
      ["b.pdf", 3],
      ["c.pdf", 1],
    ]);
    expect(await pagesOf(outcome.files[0]!.blob)).toEqual(["1", "2"]);
    expect(await pagesOf(outcome.files[1]!.blob)).toEqual(["3", "4@90", "5"]);
    expect(await pagesOf(outcome.files[2]!.blob)).toEqual(["6"]);
    expect(outcome.archive?.fileName).toBe("parts.zip");
    expect(outcome.archive?.blob.size).toBeGreaterThan(
      outcome.files.reduce((sum, f) => sum + f.blob.size, 0),
    );
  });

  it("extracts scattered pages into one file without a ZIP", async () => {
    const outcome = await splitPdf(
      await numberedPdf(10),
      [{ pages: [2, 5, 9], fileName: "x.pdf" }],
      null,
    );
    expect(outcome.archive).toBeNull();
    expect(await pagesOf(outcome.files[0]!.blob)).toEqual(["2", "5", "9"]);
  });

  it("rejects pages outside the document", async () => {
    await expect(
      splitPdf(await numberedPdf(3), [{ pages: [4], fileName: "x.pdf" }], null),
    ).rejects.toBeInstanceOf(RangeError);
  });

  it("refuses files that aren't PDFs", async () => {
    await expect(
      splitPdf(new Blob(["not a pdf"]), [{ pages: [1], fileName: "x.pdf" }], null),
    ).rejects.toEqual(new PdfFileError("not-pdf"));
  });
});

describe("readPdfPages", () => {
  it("returns each page's displayed size", async () => {
    const { pages } = await readPdfPages(await numberedPdf(3, 2));
    expect(pages).toEqual([
      { width: 101, height: 200 },
      { width: 200, height: 102 },
      { width: 103, height: 200 },
    ]);
  });
});
