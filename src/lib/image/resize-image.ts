import { type ResizeOutcome, type ResizeSettings } from "@/lib/image/resize-core";
import { domKit, renderResized } from "@/lib/image/resize-render";
import {
  decodeOnMainThread,
  releaseImage,
  runInWorker,
  supportsWorkerProcessing,
  toProcessingError,
  type ProcessingOptions,
} from "@/lib/image/processing";
import { type WorkerRequest } from "@/lib/image/worker-protocol";

/**
 * Resizes an image in the browser with the Canvas API. Runs in a Web Worker
 * when OffscreenCanvas is available, otherwise on the main thread. Rejects
 * with an ImageProcessingError.
 */
export function resizeImage(
  file: File,
  settings: ResizeSettings,
  options: ProcessingOptions = {},
): Promise<ResizeOutcome> {
  if (supportsWorkerProcessing()) {
    return runInWorker<WorkerRequest<ResizeSettings>, ResizeOutcome>(
      () => new Worker(new URL("./resize.worker.ts", import.meta.url), { type: "module" }),
      { file, settings },
      options,
    );
  }
  return resizeOnMainThread(file, settings, options);
}

async function resizeOnMainThread(
  file: File,
  settings: ResizeSettings,
  { onProgress }: ProcessingOptions,
): Promise<ResizeOutcome> {
  const { image, width, height } = await decodeOnMainThread(file);
  try {
    onProgress?.(0.2);
    return await renderResized(image, width, height, settings, domKit, (fraction) =>
      onProgress?.(0.2 + fraction * 0.8),
    );
  } catch (error) {
    throw toProcessingError(error);
  } finally {
    releaseImage(image);
  }
}
