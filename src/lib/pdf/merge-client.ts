import { ImageProcessingError, runInWorker, type ProcessingOptions } from "@/lib/image/processing";
import type * as MergeLib from "@/lib/pdf/merge-pdfs";
import { type MergeOutcome, type PdfInspection } from "@/lib/pdf/merge-pdfs";
import { type MergeWorkerRequest } from "@/lib/pdf/merge-protocol";

/*
 * Browser API for the PDF Merger. Work runs in a Web Worker; in the rare
 * browser without workers, pdf-lib is loaded on demand and runs here. Errors
 * are ImageProcessingErrors whose `detail` is the index of the file at fault.
 */

function createWorker(): Worker {
  return new Worker(new URL("./merge-pdfs.worker.ts", import.meta.url), { type: "module" });
}

const workersAvailable = () => typeof Worker !== "undefined";

async function onMainThread<T>(run: (lib: typeof MergeLib) => Promise<T>) {
  const lib = await import("@/lib/pdf/merge-pdfs");
  try {
    return await run(lib);
  } catch (error) {
    if (error instanceof lib.PdfFileError) {
      throw new ImageProcessingError(error.code, String(error.index));
    }
    throw new ImageProcessingError("unknown", error instanceof Error ? error.message : undefined);
  }
}

/** Checks a PDF can be merged and reads its page count and sizes. */
export function inspectPdfFile(
  file: File,
  options: ProcessingOptions = {},
): Promise<PdfInspection> {
  if (workersAvailable()) {
    return runInWorker<MergeWorkerRequest, PdfInspection>(
      createWorker,
      { type: "inspect", file },
      options,
    );
  }
  return onMainThread((lib) => lib.inspectPdf(file));
}

/** Merges the PDFs in the given order into one file. */
export function mergePdfFiles(
  files: readonly File[],
  options: ProcessingOptions = {},
): Promise<MergeOutcome> {
  if (workersAvailable()) {
    return runInWorker<MergeWorkerRequest, MergeOutcome>(
      createWorker,
      { type: "merge", files: [...files] },
      options,
    );
  }
  return onMainThread((lib) => lib.mergePdfs(files, options.onProgress));
}
