import { UnsupportedOutputError } from "@/lib/image/compress-core";
import { decodeImage, decodeWithImageElement } from "@/lib/image/encoders";
import {
  MAX_SOURCE_PIXELS,
  type ProcessingErrorCode,
  type WorkerResponse,
} from "@/lib/image/worker-protocol";

/** Shared plumbing for the browser-only image tools. */

export class ImageProcessingError extends Error {
  constructor(
    public readonly code: ProcessingErrorCode,
    public readonly detail?: string,
  ) {
    super(detail ? `${code}: ${detail}` : code);
    this.name = "ImageProcessingError";
  }
}

export interface ProcessingOptions {
  /** Receives progress from 0 to 1. */
  onProgress?: (fraction: number) => void;
  /** Abort to cancel; a worker is terminated immediately. */
  signal?: AbortSignal;
}

export function supportsWorkerProcessing(): boolean {
  return (
    typeof Worker !== "undefined" &&
    typeof OffscreenCanvas !== "undefined" &&
    "convertToBlob" in OffscreenCanvas.prototype
  );
}

/**
 * Sends one request to a fresh worker and resolves with its outcome. The
 * worker is always terminated afterwards, including on cancel or error.
 * `createWorker` must contain the literal `new Worker(new URL(...))` call so
 * the bundler can find the worker file.
 */
export function runInWorker<Request, Outcome>(
  createWorker: () => Worker,
  request: Request,
  { onProgress, signal }: ProcessingOptions = {},
): Promise<Outcome> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new ImageProcessingError("aborted"));
      return;
    }
    const worker = createWorker();

    const cleanup = () => {
      worker.terminate();
      signal?.removeEventListener("abort", handleAbort);
    };
    const handleAbort = () => {
      cleanup();
      reject(new ImageProcessingError("aborted"));
    };
    signal?.addEventListener("abort", handleAbort, { once: true });

    worker.addEventListener("message", (event: MessageEvent<WorkerResponse<Outcome>>) => {
      const message = event.data;
      if (message.type === "progress") {
        onProgress?.(message.value);
      } else if (message.type === "done") {
        cleanup();
        resolve(message.outcome);
      } else {
        cleanup();
        reject(new ImageProcessingError(message.code, message.detail));
      }
    });
    worker.addEventListener("error", (event) => {
      cleanup();
      reject(new ImageProcessingError("unknown", event.message));
    });

    worker.postMessage(request);
  });
}

/** Main-thread decode for browsers without worker support. Caller must release the image. */
export async function decodeOnMainThread(
  file: Blob,
): Promise<{ image: ImageBitmap | HTMLImageElement; width: number; height: number }> {
  let image: ImageBitmap | HTMLImageElement;
  try {
    image = await decodeImage(file);
  } catch {
    try {
      image = await decodeWithImageElement(file);
    } catch {
      throw new ImageProcessingError("decode-failed");
    }
  }
  const width = image instanceof HTMLImageElement ? image.naturalWidth : image.width;
  const height = image instanceof HTMLImageElement ? image.naturalHeight : image.height;
  if (width * height > MAX_SOURCE_PIXELS) {
    releaseImage(image);
    throw new ImageProcessingError("too-large");
  }
  return { image, width, height };
}

export function releaseImage(image: ImageBitmap | HTMLImageElement): void {
  if (!(image instanceof HTMLImageElement)) image.close();
}

/** Maps any thrown value to an ImageProcessingError. */
export function toProcessingError(error: unknown): ImageProcessingError {
  if (error instanceof ImageProcessingError) return error;
  if (error instanceof UnsupportedOutputError) {
    return new ImageProcessingError("unsupported-output", error.mimeType);
  }
  return new ImageProcessingError(
    "encode-failed",
    error instanceof Error ? error.message : undefined,
  );
}

/** Whether this browser can write the given format from a canvas. */
export function canEncode(type: string): boolean {
  if (typeof document === "undefined") return true;
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  return canvas.toDataURL(type).startsWith(`data:${type}`);
}

/**
 * User-facing explanation for each failure.
 * @param action What the tool does, as a verb: "compressed", "resized".
 */
export function describeImageError(
  error: unknown,
  action: string,
): { title: string; message: string } {
  const code = error instanceof ImageProcessingError ? error.code : "unknown";
  switch (code) {
    case "decode-failed":
      return {
        title: "This image couldn't be opened",
        message:
          "The file may be damaged, or saved in a format your browser can't read. Try opening it in another app and saving it again as JPG or PNG.",
      };
    case "too-large":
      return {
        title: "This image has too many pixels",
        message: `Images up to ${MAX_SOURCE_PIXELS / 1_000_000} megapixels can be ${action} safely in the browser. Please use a smaller image.`,
      };
    case "unsupported-output":
      return {
        title: "Your browser can't save this format",
        message:
          "Choose JPEG or PNG as the output format, or use a browser such as Chrome, Edge or Firefox to save WebP.",
      };
    case "encode-failed":
      return {
        title: "Processing failed",
        message:
          "Your device may have run out of memory. Close other tabs or try a smaller image, then try again.",
      };
    case "aborted":
      return { title: "Cancelled", message: "No file was created." };
    default:
      return {
        title: "Something went wrong",
        message: `The image couldn't be ${action}. Please try again or use a different image.`,
      };
  }
}
