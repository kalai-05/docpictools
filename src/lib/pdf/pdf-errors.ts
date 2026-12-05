import { ImageProcessingError } from "@/lib/image/processing";

/** Plain-language reason a PDF couldn't be used, with what to do about it. */
export function describePdfFileProblem(error: unknown): string {
  const code = error instanceof ImageProcessingError ? error.code : "unknown";
  switch (code) {
    case "not-pdf":
      return "It isn't a valid PDF. It may be a different kind of file that was renamed to .pdf.";
    case "encrypted":
      return "It's password-protected or has editing restrictions, so its pages can't be copied. Open it in a PDF reader, save or print it as a new PDF without a password, then add that copy.";
    case "damaged":
      return "It's damaged or incomplete and couldn't be read. Try downloading it again, or open it and save a new copy.";
    case "too-large":
      return "The new files would add up to more than 300 MB, too much to create safely in the browser. This happens when pages share large images or fonts. Create fewer files, for example by splitting every few pages instead of every page.";
    case "no-pages":
      return "It doesn't contain any pages that could be read.";
    default:
      return "It couldn't be read. Your device may have run out of memory: close other tabs and try again.";
  }
}
