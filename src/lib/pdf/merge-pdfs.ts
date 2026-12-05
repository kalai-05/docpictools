import { PDFDocument, type PDFPage } from "pdf-lib";

import { type ProcessingErrorCode } from "@/lib/image/worker-protocol";

/** A problem with one of the PDFs, with its position so the user can be told which file. */
export class PdfFileError extends Error {
  constructor(
    public readonly code: ProcessingErrorCode,
    public readonly index = 0,
  ) {
    super(`${code} (file ${index + 1})`);
    this.name = "PdfFileError";
  }
}

export interface PageSize {
  /** Points (1/72 inch), as the page is displayed, after rotation. */
  width: number;
  height: number;
}

export interface PdfInspection {
  pageCount: number;
  firstPage: PageSize;
  /** True when the pages don't all have the same size and orientation. */
  mixedSizes: boolean;
}

export interface MergeOutcome {
  blob: Blob;
  pageCount: number;
  fileCount: number;
}

/** The PDF signature must appear near the start; some files have a few junk bytes first. */
function hasPdfSignature(bytes: Uint8Array): boolean {
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 1024));
  return head.includes("%PDF-");
}

/**
 * Opens a PDF and checks it can be merged. Password-protected files are
 * refused: pdf-lib can't decrypt them, and copying their pages would produce
 * unreadable output.
 */
export async function openPdf(bytes: Uint8Array, index = 0): Promise<PDFDocument> {
  if (!hasPdfSignature(bytes)) throw new PdfFileError("not-pdf", index);
  let pdf: PDFDocument;
  try {
    // Load even if encrypted, then check the flag: pdf-lib's own encryption
    // error can't be told apart from other errors with instanceof.
    pdf = await PDFDocument.load(bytes, { updateMetadata: false, ignoreEncryption: true });
  } catch {
    throw new PdfFileError("damaged", index);
  }
  if (pdf.isEncrypted) throw new PdfFileError("encrypted", index);
  let pageCount: number;
  try {
    pageCount = pdf.getPages().length;
  } catch {
    throw new PdfFileError("damaged", index);
  }
  if (pageCount === 0) throw new PdfFileError("no-pages", index);
  return pdf;
}

/** Displayed size of a page, swapping width and height when it is rotated a quarter turn. */
export function displayedSize(page: PDFPage): PageSize {
  const { width, height } = page.getSize();
  const quarterTurn = Math.abs(page.getRotation().angle) % 180 === 90;
  return quarterTurn ? { width: height, height: width } : { width, height };
}

/** Reads a PDF's page count and page sizes, for showing in the file list. */
export async function inspectPdf(file: Blob): Promise<PdfInspection> {
  const pdf = await openPdf(new Uint8Array(await file.arrayBuffer()));
  const sizes = pdf.getPages().map(displayedSize);
  const first = sizes[0]!;
  const same = (size: PageSize) =>
    Math.abs(size.width - first.width) < 1 && Math.abs(size.height - first.height) < 1;
  return { pageCount: sizes.length, firstPage: first, mixedSizes: !sizes.every(same) };
}

/**
 * Joins PDFs into one, file by file in the given order and with every page in
 * its original order. Pages are copied as they are, so their size, rotation,
 * text, images and links are unchanged; nothing is rasterised or re-encoded.
 * Files are read one at a time to limit memory use.
 */
export async function mergePdfs(
  files: readonly Blob[],
  onProgress: (fraction: number) => void = () => {},
): Promise<MergeOutcome> {
  const merged = await PDFDocument.create();
  merged.setTitle("Merged PDF");
  merged.setCreator("DocPicTools");
  merged.setProducer("DocPicTools");

  for (const [index, file] of files.entries()) {
    const source = await openPdf(new Uint8Array(await file.arrayBuffer()), index);
    try {
      const pages = await merged.copyPages(source, source.getPageIndices());
      // copyPages also copies attributes a page inherits (size, rotation, resources).
      for (const page of pages) merged.addPage(page);
    } catch {
      throw new PdfFileError("damaged", index);
    }
    onProgress(((index + 1) / files.length) * 0.9);
  }

  const output = await merged.save();
  onProgress(1);
  return {
    blob: new Blob([output as Uint8Array<ArrayBuffer>], { type: "application/pdf" }),
    pageCount: merged.getPageCount(),
    fileCount: files.length,
  };
}
