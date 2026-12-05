export type ImageErrorCode =
  "decode-failed" | "too-large" | "unsupported-output" | "encode-failed" | "aborted" | "unknown";

/** Problems with a PDF file the user added. */
export type PdfErrorCode = "not-pdf" | "encrypted" | "damaged" | "no-pages";

export type ProcessingErrorCode = ImageErrorCode | PdfErrorCode;

/** Largest image area accepted (50 megapixels). Decoding uses about 4 bytes per pixel. */
export const MAX_SOURCE_PIXELS = 50_000_000;

/** Every image worker receives the file plus operation-specific settings. */
export interface WorkerRequest<Settings> {
  file: Blob;
  settings: Settings;
}

/** Messages every image worker sends back. */
export type WorkerResponse<Outcome> =
  | { type: "progress"; value: number }
  | { type: "done"; outcome: Outcome }
  | { type: "error"; code: ProcessingErrorCode; detail?: string };
