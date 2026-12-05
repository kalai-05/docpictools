import { createZip } from "@/lib/files/zip";
import { type WorkerResponse } from "@/lib/image/worker-protocol";

/* Packs files into a ZIP off the main thread, so checksumming large files doesn't freeze the page. */

export interface ZipRequest {
  entries: { name: string; blob: Blob }[];
}

const scope = self as unknown as {
  postMessage: (message: WorkerResponse<Blob>) => void;
  addEventListener: (type: "message", listener: (event: MessageEvent<ZipRequest>) => void) => void;
};

scope.addEventListener("message", async (event) => {
  try {
    const entries = [];
    for (const entry of event.data.entries) {
      entries.push({ name: entry.name, data: new Uint8Array(await entry.blob.arrayBuffer()) });
    }
    scope.postMessage({ type: "done", outcome: createZip(entries) });
  } catch (error) {
    scope.postMessage({
      type: "error",
      code: "encode-failed",
      detail: error instanceof Error ? error.message : undefined,
    });
  }
});
