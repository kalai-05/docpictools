import {
  compressImageData,
  UnsupportedOutputError,
  type CompressOutcome,
  type CompressSettings,
} from "@/lib/image/compress-core";
import { createOffscreenEncoder, decodeImage } from "@/lib/image/encoders";
import {
  MAX_SOURCE_PIXELS,
  type WorkerRequest,
  type WorkerResponse,
} from "@/lib/image/worker-protocol";

type CompressRequest = WorkerRequest<CompressSettings>;
type CompressResponse = WorkerResponse<CompressOutcome>;

/*
 * Runs decoding and encoding off the main thread so the page stays responsive.
 * The file never leaves the browser: it is passed to this worker in memory.
 */

const scope = self as unknown as {
  postMessage: (message: CompressResponse) => void;
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<CompressRequest>) => void,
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
    scope.postMessage({ type: "progress", value: 0.1 });

    const outcome = await compressImageData(
      bitmap.width,
      bitmap.height,
      settings,
      createOffscreenEncoder(bitmap, settings.outputType),
      // Decoding is the first 10%; encoding fills the rest.
      (fraction) => scope.postMessage({ type: "progress", value: 0.1 + fraction * 0.9 }),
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
