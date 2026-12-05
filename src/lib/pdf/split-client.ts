import { ImageProcessingError, runInWorker, type ProcessingOptions } from "@/lib/image/processing";
import type * as SplitLib from "@/lib/pdf/split-pdf";
import { type PdfPages, type SplitOutcome, type SplitPart } from "@/lib/pdf/split-pdf";
import { type SplitWorkerRequest } from "@/lib/pdf/split-protocol";

/*
 * Browser API for the PDF Splitter. Work runs in a Web Worker; in the rare
 * browser without workers, pdf-lib is loaded on demand and runs here.
 * Errors are ImageProcessingErrors with a PDF error code.
 */

function createWorker(): Worker {
  return new Worker(new URL("./split.worker.ts", import.meta.url), { type: "module" });
}

async function onMainThread<T>(run: (lib: typeof SplitLib) => Promise<T>) {
  const [lib, { PdfFileError }] = await Promise.all([
    import("@/lib/pdf/split-pdf"),
    import("@/lib/pdf/merge-pdfs"),
  ]);
  try {
    return await run(lib);
  } catch (error) {
    throw new ImageProcessingError(
      error instanceof PdfFileError ? error.code : "unknown",
      error instanceof Error ? error.message : undefined,
    );
  }
}

/** Checks the PDF can be split and reads the size of each page. */
export function readPdfPageSizes(file: File, options: ProcessingOptions = {}): Promise<PdfPages> {
  if (typeof Worker !== "undefined") {
    return runInWorker<SplitWorkerRequest, PdfPages>(
      createWorker,
      { type: "pages", file },
      options,
    );
  }
  return onMainThread((lib) => lib.readPdfPages(file));
}

/** Creates the part files, plus a ZIP of them when `archiveName` is given. */
export function splitPdfFile(
  file: File,
  parts: SplitPart[],
  archiveName: string | null,
  options: ProcessingOptions = {},
): Promise<SplitOutcome> {
  if (typeof Worker !== "undefined") {
    return runInWorker<SplitWorkerRequest, SplitOutcome>(
      createWorker,
      { type: "split", file, parts, archiveName },
      options,
    );
  }
  return onMainThread((lib) => lib.splitPdf(file, parts, archiveName, options.onProgress));
}
