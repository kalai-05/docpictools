import { chunkPages, parsePageRanges, uniquePages } from "@/lib/pdf/page-ranges";

export type SplitMode = "extract" | "single" | "every" | "ranges";

export interface SplitInputs {
  mode: SplitMode;
  /** Extract: the pages to keep, e.g. "1-3, 5". */
  selection: string;
  /** Every: pages per file, as typed. */
  every: string;
  /** Ranges: one file per item, e.g. "1-3, 4-6, 7-". */
  ranges: string;
}

/** Most files one split may create. */
export const MAX_SPLIT_FILES = 1000;

export type SplitPlan =
  | { ok: true; groups: number[][] }
  /** `empty` means nothing entered yet: not an error to show in red. */
  | { ok: false; error: string; empty?: boolean };

/** Works out which pages go into each output file. */
export function planSplit(inputs: SplitInputs, pageCount: number): SplitPlan {
  let groups: number[][];
  switch (inputs.mode) {
    case "extract": {
      if (!inputs.selection.trim()) {
        return { ok: false, empty: true, error: "Select the pages to extract." };
      }
      const check = parsePageRanges(inputs.selection, pageCount);
      if (!check.ok) return check;
      groups = [uniquePages(check.groups)];
      break;
    }
    case "single":
      groups = chunkPages(pageCount, 1);
      break;
    case "every": {
      const text = inputs.every.trim();
      if (!/^\d+$/.test(text)) return { ok: false, error: "Enter a whole number of pages." };
      const size = Number(text);
      if (size < 1) return { ok: false, error: "Each file needs at least 1 page." };
      if (size >= pageCount) {
        return {
          ok: false,
          error: `Use a number below ${pageCount}, the number of pages in this PDF, so it is split into more than one file.`,
        };
      }
      groups = chunkPages(pageCount, size);
      break;
    }
    case "ranges": {
      if (!inputs.ranges.trim()) {
        return { ok: false, empty: true, error: "Enter the page ranges, one per file." };
      }
      const check = parsePageRanges(inputs.ranges, pageCount);
      if (!check.ok) return check;
      groups = check.groups;
      break;
    }
  }
  if (groups.length > MAX_SPLIT_FILES) {
    return {
      ok: false,
      error: `That would create ${groups.length.toLocaleString("en")} files. The maximum is ${MAX_SPLIT_FILES.toLocaleString("en")}; split every few pages instead.`,
    };
  }
  return { ok: true, groups };
}

/** A starting point for custom ranges: the PDF cut in half, e.g. "1-5, 6-10". */
export function defaultRanges(pageCount: number): string {
  if (pageCount < 2) return "1";
  const half = Math.ceil(pageCount / 2);
  const first = half === 1 ? "1" : `1-${half}`;
  const second = half + 1 === pageCount ? `${pageCount}` : `${half + 1}-${pageCount}`;
  return `${first}, ${second}`;
}
