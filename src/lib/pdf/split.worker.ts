import { type WorkerResponse } from "@/lib/image/worker-protocol";
import { PdfFileError } from "@/lib/pdf/merge-pdfs";
import { readPdfPages, splitPdf } from "@/lib/pdf/split-pdf";
import { type SplitWorkerRequest } from "@/lib/pdf/split-protocol";

/*
 * Reads and splits a PDF off the main thread. The file is passed to this
 * worker in memory and never sent anywhere.
 */

const scope = self as unknown as {
  postMessage: (message: WorkerResponse<unknown>) => void;
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<SplitWorkerRequest>) => void,
  ) => void;
};

scope.addEventListener("message", async (event) => {
  const request = event.data;
  try {
    const outcome =
      request.type === "pages"
        ? await readPdfPages(request.file)
        : await splitPdf(request.file, request.parts, request.archiveName, (value) =>
            scope.postMessage({ type: "progress", value }),
          );
    scope.postMessage({ type: "done", outcome });
  } catch (error) {
    scope.postMessage({
      type: "error",
      code: error instanceof PdfFileError ? error.code : "unknown",
      detail: error instanceof Error ? error.message : undefined,
    });
  }
});
