import { formatBytes, MAX_FILE_SIZE_BYTES } from "@/lib/files/validation";
import { type ImagesToPdfSettings } from "@/lib/pdf/images-to-pdf";

/** What the main thread sends to the PDF worker: the images in page order. */
export interface ImagesToPdfRequest {
  files: Blob[];
  settings: ImagesToPdfSettings;
}

/** Most images in one PDF. */
export const MAX_PDF_IMAGES = 50;
/** Largest single image file. */
export const MAX_PDF_IMAGE_BYTES = MAX_FILE_SIZE_BYTES.image;
/**
 * Largest total of all images. Building the PDF holds the images and the
 * finished file in memory together, so this keeps phones from running out.
 */
export const MAX_PDF_TOTAL_BYTES = 150 * 1024 * 1024;

export const pdfLimitsText = `Up to ${MAX_PDF_IMAGES} images, ${formatBytes(MAX_PDF_IMAGE_BYTES)} each and ${formatBytes(MAX_PDF_TOTAL_BYTES)} in total`;
