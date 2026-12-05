import { decodeImage } from "@/lib/image/encoders";
import { offscreenKit } from "@/lib/image/resize-render";
import { type WorkerResponse } from "@/lib/image/worker-protocol";
import { createConverter } from "@/lib/pdf/convert-image";
import { buildImagesPdf, PdfImageError, type ImagesToPdfOutcome } from "@/lib/pdf/images-to-pdf";
import { type ImagesToPdfRequest } from "@/lib/pdf/images-to-pdf-protocol";

/*
 * Builds the PDF off the main thread, so the page stays responsive. The images
 * are passed to this worker in memory and never sent anywhere.
 */

const scope = self as unknown as {
  postMessage: (message: WorkerResponse<ImagesToPdfOutcome>) => void;
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<ImagesToPdfRequest>) => void,
  ) => void;
};

const convert = createConverter(
  offscreenKit,
  async (file) => {
    const bitmap = await decodeImage(file);
    return { image: bitmap, width: bitmap.width, height: bitmap.height };
  },
  (image) => (image as ImageBitmap).close(),
);

scope.addEventListener("message", async (event) => {
  const { files, settings } = event.data;
  try {
    const outcome = await buildImagesPdf(files, settings, convert, (value) =>
      scope.postMessage({ type: "progress", value }),
    );
    scope.postMessage({ type: "done", outcome });
  } catch (error) {
    if (error instanceof PdfImageError) {
      scope.postMessage({
        type: "error",
        code: error.code,
        detail: String(error.index),
      });
    } else {
      scope.postMessage({
        type: "error",
        code: "encode-failed",
        detail: error instanceof Error ? error.message : undefined,
      });
    }
  }
});
