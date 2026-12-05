import { PDFDocument } from "pdf-lib";

import { createZip } from "@/lib/files/zip";
import { displayedSize, openPdf, PdfFileError, type PageSize } from "@/lib/pdf/merge-pdfs";

export interface PdfPages {
  /** Displayed size of every page, in order. */
  pages: PageSize[];
}

/** One output file: which pages (1-based, in order) and its name. */
export interface SplitPart {
  pages: number[];
  fileName: string;
}

export interface SplitFile {
  blob: Blob;
  fileName: string;
  pageCount: number;
}

export interface SplitOutcome {
  files: SplitFile[];
  /** All files in one ZIP, when there is more than one. */
  archive: { blob: Blob; fileName: string } | null;
}

/**
 * Most bytes the split files may add up to. Pages that share fonts or images
 * carry a copy into every file, so splitting into many files can produce far
 * more data than the original; this keeps memory use safe.
 */
export const MAX_SPLIT_OUTPUT_BYTES = 300 * 1024 * 1024;

/** Reads the size of every page, for the page overview. */
export async function readPdfPages(file: Blob): Promise<PdfPages> {
  const pdf = await openPdf(new Uint8Array(await file.arrayBuffer()));
  return { pages: pdf.getPages().map(displayedSize) };
}

/**
 * Creates one PDF per part by copying the chosen pages from the original. Pages
 * are copied as they are (size, rotation, text, images and links unchanged).
 * The original is read once; each output is saved before the next is built.
 */
export async function splitPdf(
  file: Blob,
  parts: readonly SplitPart[],
  archiveName: string | null,
  onProgress: (fraction: number) => void = () => {},
): Promise<SplitOutcome> {
  const source = await openPdf(new Uint8Array(await file.arrayBuffer()));
  const pageCount = source.getPageCount();
  const files: SplitFile[] = [];
  const zipEntries: { name: string; data: Uint8Array }[] = [];
  let totalBytes = 0;

  for (const [index, part] of parts.entries()) {
    if (part.pages.length === 0 || part.pages.some((page) => page < 1 || page > pageCount)) {
      throw new RangeError(`Part ${index + 1} has pages outside 1-${pageCount}.`);
    }
    const output = await PDFDocument.create();
    output.setCreator("DocPicTools");
    output.setProducer("DocPicTools");
    const title = source.getTitle();
    if (title) output.setTitle(title);
    try {
      const pages = await output.copyPages(
        source,
        part.pages.map((page) => page - 1),
      );
      for (const page of pages) output.addPage(page);
    } catch {
      throw new PdfFileError("damaged");
    }
    const bytes = await output.save();
    totalBytes += bytes.length;
    if (totalBytes > MAX_SPLIT_OUTPUT_BYTES) throw new PdfFileError("too-large");
    files.push({
      blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "application/pdf" }),
      fileName: part.fileName,
      pageCount: part.pages.length,
    });
    if (archiveName) zipEntries.push({ name: part.fileName, data: bytes });
    onProgress(((index + 1) / parts.length) * (archiveName ? 0.9 : 1));
  }

  const archive =
    archiveName && files.length > 1 ? { blob: createZip(zipEntries), fileName: archiveName } : null;
  onProgress(1);
  return { files, archive };
}
