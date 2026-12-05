import { UnsupportedOutputError } from "@/lib/image/compress-core";
import {
  renderConverted,
  type ConvertOutcome,
  type ConvertSettings,
} from "@/lib/image/convert-render";
import { decodeImage } from "@/lib/image/encoders";
import { ImageProcessingError } from "@/lib/image/processing";
import { offscreenKit } from "@/lib/image/resize-render";
import {
  MAX_SOURCE_PIXELS,
  type WorkerRequest,
  type WorkerResponse,
} from "@/lib/image/worker-protocol";

/*
 * Decodes and re-encodes one image off the main thread. The file stays in
 * the browser: it is passed to this worker in memory and never sent anywhere.
 */

const scope = self as unknown as {
  postMessage: (message: WorkerResponse<ConvertOutcome>) => void;
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<WorkerRequest<ConvertSettings>>) => void,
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
    scope.postMessage({ type: "progress", value: 0.4 });
    const outcome = await renderConverted(
      bitmap,
      bitmap.width,
      bitmap.height,
      settings,
      offscreenKit,
    );
    scope.postMessage({ type: "done", outcome });
  } catch (error) {
    if (error instanceof ImageProcessingError) {
      scope.postMessage({ type: "error", code: error.code, detail: error.detail });
    } else if (error instanceof UnsupportedOutputError) {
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
