/**
 * Page range text such as "1-3, 5, 8-" (1-based, as people count pages).
 * Items are separated by commas or spaces; "8-" means page 8 to the end.
 */

export type RangeCheck =
  | {
      ok: true;
      /** One entry per item, in the order typed, each listing its pages. */
      groups: number[][];
    }
  | { ok: false; error: string };

export function parsePageRanges(text: string, pageCount: number): RangeCheck {
  const items = text
    .split(/[,;\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  if (items.length === 0) return { ok: false, error: "Enter at least one page or range." };

  const groups: number[][] = [];
  for (const raw of items) {
    // Accept en and em dashes, which some keyboards and copied text use.
    const item = raw.replace(/[–—]/g, "-");
    const match = /^(\d+)(?:-(\d*))?$/.exec(item);
    if (!match) {
      return {
        ok: false,
        error: `“${raw}” isn't a page or range. Use numbers like 5, ranges like 1-3, or 8- for page 8 to the end.`,
      };
    }
    const start = Number(match[1]);
    const end = match[2] === undefined ? start : match[2] === "" ? pageCount : Number(match[2]);
    if (start < 1 || end < 1) return { ok: false, error: "Page numbers start at 1." };
    const tooHigh = Math.max(start, end);
    if (tooHigh > pageCount) {
      return {
        ok: false,
        error: `There is no page ${tooHigh}: this PDF has ${pageCount} page${pageCount === 1 ? "" : "s"}.`,
      };
    }
    if (end < start) {
      return { ok: false, error: `Write the range ${raw} from low to high, as ${end}-${start}.` };
    }
    groups.push(Array.from({ length: end - start + 1 }, (_, index) => start + index));
  }
  return { ok: true, groups };
}

/** Every page in the groups, once each, in document order. */
export function uniquePages(groups: readonly number[][]): number[] {
  return [...new Set(groups.flat())].sort((a, b) => a - b);
}

/** Compact text for a set of pages: [1, 2, 3, 5, 8, 9] → "1-3, 5, 8-9". */
export function formatPageRanges(pages: readonly number[]): string {
  const sorted = [...new Set(pages)].sort((a, b) => a - b);
  const parts: string[] = [];
  let index = 0;
  while (index < sorted.length) {
    const start = sorted[index]!;
    let end = start;
    while (sorted[index + 1] === end + 1) {
      index += 1;
      end += 1;
    }
    parts.push(start === end ? `${start}` : `${start}-${end}`);
    index += 1;
  }
  return parts.join(", ");
}

/** Pages 1..pageCount in groups of `size`: chunkPages(7, 3) → [[1,2,3],[4,5,6],[7]]. */
export function chunkPages(pageCount: number, size: number): number[][] {
  const groups: number[][] = [];
  for (let start = 1; start <= pageCount; start += size) {
    const end = Math.min(pageCount, start + size - 1);
    groups.push(Array.from({ length: end - start + 1 }, (_, index) => start + index));
  }
  return groups;
}

/** True when the pages are consecutive and ascending, like 4, 5, 6. */
export function isContinuous(pages: readonly number[]): boolean {
  return pages.every((page, index) => index === 0 || page === pages[index - 1]! + 1);
}
