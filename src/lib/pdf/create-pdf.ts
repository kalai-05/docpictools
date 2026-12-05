import {
  decodeOnMainThread,
  ImageProcessingError,
  releaseImage,
  runInWorker,
  supportsWorkerProcessing,
  type ProcessingOptions,
} from "@/lib/image/processing";
import { type ImagesToPdfOutcome, type ImagesToPdfSettings } from "@/lib/pdf/images-to-pdf";
import { type ImagesToPdfRequest } from "@/lib/pdf/images-to-pdf-protocol";

/**
 * Turns images into one PDF, entirely in the browser. Runs in a Web Worker
 * when possible; otherwise pdf-lib is loaded on demand and runs on the main
 * thread. Rejects with an ImageProcessingError whose `detail` is the index of
 * the image that failed, when one did.
 */
export async function imagesToPdf(
  files: readonly File[],
  settings: ImagesToPdfSettings,
  options: ProcessingOptions = {},
): Promise<ImagesToPdfOutcome> {
  if (supportsWorkerProcessing()) {
    return runInWorker<ImagesToPdfRequest, ImagesToPdfOutcome>(
      () =>
        new Worker(new URL("./images-to-pdf.worker.ts", import.meta.url), {
          type: "module",
        }),
      { files: [...files], settings },
      options,
    );
  }

  const [{ buildImagesPdf, PdfImageError }, { createConverter }, { domKit }] = await Promise.all([
    import("@/lib/pdf/images-to-pdf"),
    import("@/lib/pdf/convert-image"),
    import("@/lib/image/resize-render"),
  ]);
  if (options.signal?.aborted) throw new ImageProcessingError("aborted");
  try {
    return await buildImagesPdf(
      files,
      settings,
      createConverter(domKit, decodeOnMainThread, releaseImage),
      options.onProgress,
    );
  } catch (error) {
    if (error instanceof PdfImageError) {
      throw new ImageProcessingError(error.code, String(error.index));
    }
    throw new ImageProcessingError(
      "encode-failed",
      error instanceof Error ? error.message : undefined,
    );
  }
}
