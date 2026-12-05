import { decodeImage } from "@/lib/image/encoders";
import { type ResizeOutcome, type ResizeSettings } from "@/lib/image/resize-core";
import { offscreenKit, renderResized } from "@/lib/image/resize-render";
import { UnsupportedOutputError } from "@/lib/image/compress-core";
import {
  MAX_SOURCE_PIXELS,
  type WorkerRequest,
  type WorkerResponse,
} from "@/lib/image/worker-protocol";

/*
 * Decodes and resizes off the main thread. The file stays in the browser:
 * it is passed to this worker in memory and never sent anywhere.
 */

const scope = self as unknown as {
  postMessage: (message: WorkerResponse<ResizeOutcome>) => void;
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<WorkerRequest<ResizeSettings>>) => void,
  ) => void;
};

scope.addEventListener("message", async (event) => {
  const { file, settings } = event.data;
  let bitmap: ImageBitmap | null = null;
  try {
    try {
      bitmap = await decodeImage(file);
    } catch {
      scope.postMessage({ type: "error", code: "decode-failed" });
      return;
    }
    if (bitmap.width * bitmap.height > MAX_SOURCE_PIXELS) {
      scope.postMessage({ type: "error", code: "too-large" });
      return;
    }
    scope.postMessage({ type: "progress", value: 0.2 });
    const outcome = await renderResized(
      bitmap,
      bitmap.width,
      bitmap.height,
      settings,
      offscreenKit,
      (fraction) => scope.postMessage({ type: "progress", value: 0.2 + fraction * 0.8 }),
    );
    scope.postMessage({ type: "done", outcome });
  } catch (error) {
    if (error instanceof UnsupportedOutputError) {
      scope.postMessage({ type: "error", code: "unsupported-output", detail: error.mimeType });
    } else {
      scope.postMessage({
        type: "error",
        code: "encode-failed",
        detail: error instanceof Error ? error.message : undefined,
      });
    }
  } finally {
    bitmap?.close();
  }
});
