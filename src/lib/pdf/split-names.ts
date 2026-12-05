import { sanitizeFileName } from "@/lib/files/download";
import { isContinuous } from "@/lib/pdf/page-ranges";

/** "report.pdf" → "report". */
export function pdfBaseName(fileName: string): string {
  return fileName.replace(/\.pdf$/i, "") || "document";
}

/**
 * File names for the parts: "report-page-05.pdf", "report-pages-01-03.pdf", or
 * "report-selected-pages.pdf" for pages that aren't one continuous run.
 * Numbers are padded so files sort in page order. Repeated names get a suffix.
 */
export function partFileNames(
  base: string,
  parts: readonly (readonly number[])[],
  pageCount: number,
): string[] {
  const width = String(pageCount).length;
  const pad = (page: number) => String(page).padStart(width, "0");
  const used = new Map<string, number>();
  return parts.map((pages) => {
    const first = pages[0]!;
    const last = pages[pages.length - 1]!;
    const label = !isContinuous(pages)
      ? "selected-pages"
      : first === last
        ? `page-${pad(first)}`
        : `pages-${pad(first)}-${pad(last)}`;
    const stem = `${base}-${label}`;
    const seen = used.get(stem) ?? 0;
    used.set(stem, seen + 1);
    return sanitizeFileName(`${seen === 0 ? stem : `${stem}-${seen + 1}`}.pdf`);
  });
}
