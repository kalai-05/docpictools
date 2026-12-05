import {
  renderConverted,
  type ConvertOutcome,
  type ConvertSettings,
} from "@/lib/image/convert-render";
import {
  decodeOnMainThread,
  releaseImage,
  runInWorker,
  supportsWorkerProcessing,
  toProcessingError,
  type ProcessingOptions,
} from "@/lib/image/processing";
import { domKit } from "@/lib/image/resize-render";
import { type WorkerRequest } from "@/lib/image/worker-protocol";

/**
 * Converts one image to another format in the browser with the Canvas API.
 * Runs in a Web Worker when OffscreenCanvas is available, otherwise on the
 * main thread. Rejects with an ImageProcessingError.
 */
export function convertImage(
  file: Blob,
  settings: ConvertSettings,
  options: ProcessingOptions = {},
): Promise<ConvertOutcome> {
  if (supportsWorkerProcessing()) {
    return runInWorker<WorkerRequest<ConvertSettings>, ConvertOutcome>(
      () => new Worker(new URL("./convert.worker.ts", import.meta.url), { type: "module" }),
      { file, settings },
      options,
    );
  }
  return convertOnMainThread(file, settings, options);
}

async function convertOnMainThread(
  file: Blob,
  settings: ConvertSettings,
  { onProgress }: ProcessingOptions,
): Promise<ConvertOutcome> {
  const { image, width, height } = await decodeOnMainThread(file);
  try {
    onProgress?.(0.4);
    return await renderConverted(image, width, height, settings, domKit);
  } catch (error) {
    throw toProcessingError(error);
  } finally {
    releaseImage(image);
  }
}
