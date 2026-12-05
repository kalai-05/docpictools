import { type WorkerResponse } from "@/lib/image/worker-protocol";
import { inspectPdf, mergePdfs, PdfFileError } from "@/lib/pdf/merge-pdfs";
import { type MergeWorkerRequest } from "@/lib/pdf/merge-protocol";

/*
 * Reads and merges PDFs off the main thread, so large files don't freeze the
 * page. The files are passed to this worker in memory and never sent anywhere.
 */

const scope = self as unknown as {
  postMessage: (message: WorkerResponse<unknown>) => void;
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<MergeWorkerRequest>) => void,
  ) => void;
};

scope.addEventListener("message", async (event) => {
  const request = event.data;
  try {
    const outcome =
      request.type === "inspect"
        ? await inspectPdf(request.file)
        : await mergePdfs(request.files, (value) => scope.postMessage({ type: "progress", value }));
    scope.postMessage({ type: "done", outcome });
  } catch (error) {
    if (error instanceof PdfFileError) {
      scope.postMessage({ type: "error", code: error.code, detail: String(error.index) });
    } else {
      scope.postMessage({
        type: "error",
        code: "unknown",
        detail: error instanceof Error ? error.message : undefined,
      });
    }
  }
});
