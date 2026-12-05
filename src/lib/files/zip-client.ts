import type { ZipRequest } from "@/lib/files/zip.worker";
import { createZip } from "@/lib/files/zip";
import { runInWorker, type ProcessingOptions } from "@/lib/image/processing";

/** Packs files into a ZIP, in a Web Worker when available. */
export async function zipFiles(
  entries: ZipRequest["entries"],
  options: ProcessingOptions = {},
): Promise<Blob> {
  if (typeof Worker !== "undefined") {
    return runInWorker<ZipRequest, Blob>(
      () => new Worker(new URL("./zip.worker.ts", import.meta.url), { type: "module" }),
      { entries },
      options,
    );
  }
  const data = await Promise.all(
    entries.map(async (entry) => ({
      name: entry.name,
      data: new Uint8Array(await entry.blob.arrayBuffer()),
    })),
  );
  return createZip(data);
}
