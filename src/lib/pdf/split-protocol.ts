import { type SplitPart } from "@/lib/pdf/split-pdf";

/** Messages the main thread sends to the PDF split worker. */
export type SplitWorkerRequest =
  | { type: "pages"; file: Blob }
  | { type: "split"; file: Blob; parts: SplitPart[]; archiveName: string | null };
