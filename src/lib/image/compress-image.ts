import {
  compressImageData,
  type CompressOutcome,
  type CompressSettings,
} from "@/lib/image/compress-core";
import { createCanvasEncoder } from "@/lib/image/encoders";
import {
  decodeOnMainThread,
  ImageProcessingError,
  releaseImage,
  runInWorker,
  supportsWorkerProcessing,
  toProcessingError,
  type ProcessingOptions,
} from "@/lib/image/processing";
import { type WorkerRequest } from "@/lib/image/worker-protocol";

/**
 * Compresses an image entirely in the browser. Uses a Web Worker with
 * OffscreenCanvas when available so the UI never freezes, and falls back to
 * the main thread in older browsers. Rejects with an ImageProcessingError.
 */
export function compressImage(
  file: File,
  settings: CompressSettings,
  options: ProcessingOptions = {},
): Promise<CompressOutcome> {
  if (supportsWorkerProcessing()) {
    return runInWorker<WorkerRequest<CompressSettings>, CompressOutcome>(
      () => new Worker(new URL("./compress.worker.ts", import.meta.url), { type: "module" }),
      { file, settings },
      options,
    );
  }
  return compressOnMainThread(file, settings, options);
}

async function compressOnMainThread(
  file: File,
  settings: CompressSettings,
  { onProgress, signal }: ProcessingOptions,
): Promise<CompressOutcome> {
  const { image, width, height } = await decodeOnMainThread(file);
  try {
    onProgress?.(0.1);
    const encode = createCanvasEncoder(image, settings.outputType);
    return await compressImageData(
      width,
      height,
      settings,
      async (w, h, q) => {
        if (signal?.aborted) throw new ImageProcessingError("aborted");
        // Yield between encodes so the page can repaint and respond to Cancel.
        await new Promise((resolve) => setTimeout(resolve, 0));
        return encode(w, h, q);
      },
      (fraction) => onProgress?.(0.1 + fraction * 0.9),
    );
  } catch (error) {
    throw toProcessingError(error);
  } finally {
    releaseImage(image);
  }
}
