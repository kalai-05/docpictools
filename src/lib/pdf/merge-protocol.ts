import { formatBytes, MAX_FILE_SIZE_BYTES } from "@/lib/files/validation";

/** Messages the main thread sends to the PDF merge worker. */
export type MergeWorkerRequest = { type: "inspect"; file: Blob } | { type: "merge"; files: Blob[] };

/** Most files in one merge. */
export const MAX_MERGE_FILES = 50;
/** Largest single PDF. */
export const MAX_MERGE_FILE_BYTES = MAX_FILE_SIZE_BYTES.pdf;
/**
 * Largest total of all PDFs. Merging holds the files and the result in memory
 * together, so this keeps phones and older computers from running out.
 */
export const MAX_MERGE_TOTAL_BYTES = 200 * 1024 * 1024;

export const mergeLimitsText = `Up to ${MAX_MERGE_FILES} files, ${formatBytes(MAX_MERGE_FILE_BYTES)} each and ${formatBytes(MAX_MERGE_TOTAL_BYTES)} in total`;
