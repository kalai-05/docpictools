import {
  concatTransformationMatrix,
  drawObject,
  PDFDocument,
  popGraphicsState,
  pushGraphicsState,
  type PDFImage,
} from "pdf-lib";

import { readImageHeader, orientedSize, type ImageHeader } from "@/lib/image/image-header";
import { MAX_SOURCE_PIXELS, type ImageErrorCode } from "@/lib/image/worker-protocol";
import { computePageLayout, orientationMatrix, type PageSettings } from "@/lib/pdf/page-layout";

/** Decodes an image (orientation applied) and re-encodes it as JPEG or PNG. */
export type ConvertImage = (
  file: Blob,
  type: "image/jpeg" | "image/png",
) => Promise<{ bytes: Uint8Array; downscaled: boolean }>;

export interface ImagesToPdfSettings extends PageSettings {
  /** Document title stored in the PDF's properties. */
  title: string;
}

export interface ImagesToPdfOutcome {
  blob: Blob;
  pageCount: number;
  /** Images that had to be re-encoded (WebP, or files a PDF can't hold as they are). */
  convertedCount: number;
  /** Images reduced in size to fit the browser's canvas limit while converting. */
  downscaledCount: number;
}

/** Failure tied to one image, so the user can be told which file to fix. */
export class PdfImageError extends Error {
  constructor(
    public readonly code: ImageErrorCode,
    public readonly index: number,
  ) {
    super(`${code} (image ${index + 1})`);
    this.name = "PdfImageError";
  }
}

/**
 * Builds one PDF with a page per image, in the given order.
 *
 * JPEG and PNG files are embedded unchanged, so there is no quality loss; a
 * JPEG's EXIF orientation is applied with a transformation matrix instead of
 * re-encoding. WebP, which PDF can't hold, is converted first: to PNG when it
 * may be transparent or is lossless, otherwise to high-quality JPEG.
 *
 * Images are read one at a time so only one file is held twice in memory.
 */
export async function buildImagesPdf(
  files: readonly Blob[],
  settings: ImagesToPdfSettings,
  convert: ConvertImage,
  onProgress: (fraction: number) => void = () => {},
): Promise<ImagesToPdfOutcome> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(settings.title);
  pdf.setCreator("DocPicTools");
  pdf.setProducer("DocPicTools");

  let convertedCount = 0;
  let downscaledCount = 0;

  for (const [index, file] of files.entries()) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const header = readImageHeader(bytes);
    if (!header) throw new PdfImageError("decode-failed", index);
    if (header.width * header.height > MAX_SOURCE_PIXELS) {
      throw new PdfImageError("too-large", index);
    }

    let embedded: {
      image: PDFImage;
      orientation: number;
      converted: boolean;
      downscaled: boolean;
    };
    try {
      embedded = await embedImage(pdf, file, bytes, header, convert);
    } catch (error) {
      if (error instanceof PdfImageError) throw error;
      throw new PdfImageError("decode-failed", index);
    }
    if (embedded.converted) convertedCount += 1;
    if (embedded.downscaled) downscaledCount += 1;

    // Lay the page out by the displayed shape, after orientation.
    const display = orientedSize({
      width: embedded.image.width,
      height: embedded.image.height,
      orientation: embedded.orientation,
    });
    // Converted images may have been reduced; keep the original's page size for "image".
    const sizeSource = embedded.downscaled ? orientedSize(header) : display;
    const layout = computePageLayout(sizeSource.width, sizeSource.height, settings);
    const page = pdf.addPage([layout.pageWidth, layout.pageHeight]);
    const name = page.node.newXObject("Image", embedded.image.ref);
    page.pushOperators(
      pushGraphicsState(),
      concatTransformationMatrix(
        ...orientationMatrix(embedded.orientation, layout.x, layout.y, layout.width, layout.height),
      ),
      drawObject(name),
      popGraphicsState(),
    );

    onProgress(((index + 1) / files.length) * 0.9);
  }

  const output = await pdf.save();
  onProgress(1);
  return {
    blob: new Blob([output as Uint8Array<ArrayBuffer>], {
      type: "application/pdf",
    }),
    pageCount: files.length,
    convertedCount,
    downscaledCount,
  };
}

async function embedImage(
  pdf: PDFDocument,
  file: Blob,
  bytes: Uint8Array,
  header: ImageHeader,
  convert: ConvertImage,
): Promise<{
  image: PDFImage;
  orientation: number;
  converted: boolean;
  downscaled: boolean;
}> {
  if (header.format === "jpeg" && header.pdfCompatible) {
    try {
      return {
        image: await pdf.embedJpg(bytes),
        orientation: header.orientation,
        converted: false,
        downscaled: false,
      };
    } catch {
      // Fall through to conversion.
    }
  }
  if (header.format === "png") {
    try {
      return {
        image: await pdf.embedPng(bytes),
        orientation: 1,
        converted: false,
        downscaled: false,
      };
    } catch {
      // Unusual PNG variant: let the browser decode it instead.
    }
  }

  const keepAlpha = header.format === "png" || Boolean(header.hasAlpha || header.lossless);
  const target = keepAlpha ? "image/png" : "image/jpeg";
  const result = await convert(file, target);
  // The browser applied the orientation while decoding.
  const image =
    target === "image/png" ? await pdf.embedPng(result.bytes) : await pdf.embedJpg(result.bytes);
  return {
    image,
    orientation: 1,
    converted: true,
    downscaled: result.downscaled,
  };
}
