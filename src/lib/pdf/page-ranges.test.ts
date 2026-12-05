import { describe, expect, it } from "vitest";

import {
  chunkPages,
  formatPageRanges,
  isContinuous,
  parsePageRanges,
  uniquePages,
} from "@/lib/pdf/page-ranges";
import { partFileNames, pdfBaseName } from "@/lib/pdf/split-names";

describe("parsePageRanges", () => {
  it("reads pages, ranges and open-ended ranges in typed order", () => {
    expect(parsePageRanges("1-3, 5, 8-", 10)).toEqual({
      ok: true,
      groups: [[1, 2, 3], [5], [8, 9, 10]],
    });
    expect(parsePageRanges("7 2", 10)).toEqual({ ok: true, groups: [[7], [2]] });
    expect(parsePageRanges("2–4", 10)).toEqual({ ok: true, groups: [[2, 3, 4]] });
  });

  it("explains each kind of mistake", () => {
    expect(parsePageRanges("", 5)).toMatchObject({ ok: false, error: /at least one/ });
    expect(parsePageRanges("1-3, x", 5)).toMatchObject({ ok: false, error: /“x” isn't a page/ });
    expect(parsePageRanges("0", 5)).toMatchObject({ ok: false, error: /start at 1/ });
    expect(parsePageRanges("4-9", 5)).toMatchObject({
      ok: false,
      error: /no page 9: this PDF has 5 pages/,
    });
    expect(parsePageRanges("5-3", 5)).toMatchObject({ ok: false, error: /as 3-5/ });
  });
});

describe("range helpers", () => {
  it("collects unique pages in document order", () => {
    expect(uniquePages([[5, 6], [1], [6, 7]])).toEqual([1, 5, 6, 7]);
  });

  it("formats pages compactly", () => {
    expect(formatPageRanges([9, 1, 2, 3, 5, 8])).toBe("1-3, 5, 8-9");
    expect(formatPageRanges([])).toBe("");
  });

  it("chunks pages", () => {
    expect(chunkPages(7, 3)).toEqual([[1, 2, 3], [4, 5, 6], [7]]);
    expect(chunkPages(2, 1)).toEqual([[1], [2]]);
  });

  it("detects continuous runs", () => {
    expect(isContinuous([4, 5, 6])).toBe(true);
    expect(isContinuous([1, 3])).toBe(false);
  });
});

describe("partFileNames", () => {
  it("names parts by their pages, padded to sort correctly", () => {
    expect(partFileNames("report", [[1], [2, 3], [10, 11, 12]], 120)).toEqual([
      "report-page-001.pdf",
      "report-pages-002-003.pdf",
      "report-pages-010-012.pdf",
    ]);
  });

  it("names a scattered selection and avoids duplicate names", () => {
    expect(
      partFileNames(
        "a",
        [
          [1, 3],
          [2, 4],
        ],
        9,
      ),
    ).toEqual(["a-selected-pages.pdf", "a-selected-pages-2.pdf"]);
  });

  it("strips the .pdf extension", () => {
    expect(pdfBaseName("Scan.PDF")).toBe("Scan");
    expect(pdfBaseName(".pdf")).toBe("document");
  });
});
