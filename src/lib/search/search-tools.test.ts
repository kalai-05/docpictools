import { describe, expect, it } from "vitest";

import { categories, tools } from "@/config/tools";
import { normalizeSearchText, searchTools } from "@/lib/search/search-tools";

const categoryNames = Object.fromEntries(
  Object.values(categories).map((category) => [category.slug, category.name]),
);

const search = (query: string) => searchTools(query, tools, categoryNames).map((tool) => tool.slug);

describe("normalizeSearchText", () => {
  it("lowercases, strips accents and punctuation", () => {
    expect(normalizeSearchText("  JPG→PDF!  Résumé ")).toBe("jpg pdf resume");
  });
});

describe("searchTools", () => {
  it("returns nothing for an empty or whitespace query", () => {
    expect(search("")).toEqual([]);
    expect(search("   ")).toEqual([]);
  });

  it("matches tool names by prefix", () => {
    expect(search("compress")[0]).toBe("image-compressor");
    expect(search("merg")[0]).toBe("pdf-merger");
  });

  it("is case-insensitive", () => {
    expect(search("PASSPORT")).toEqual(search("passport"));
    expect(search("passport")[0]).toBe("passport-photo-resizer");
  });

  it("ranks the exact tool first for multi-word queries", () => {
    expect(search("jpg to pdf")[0]).toBe("jpg-to-pdf");
    expect(search("image resizer")[0]).toBe("image-resizer");
  });

  it("finds tools through search terms", () => {
    expect(search("shrink")).toContain("image-compressor");
    expect(search("combine")).toContain("pdf-merger");
    expect(search("visa")).toContain("passport-photo-resizer");
  });

  it("finds tools by category name", () => {
    const pdfTools = search("pdf");
    for (const slug of ["pdf-merger", "pdf-splitter", "jpg-to-pdf"]) {
      expect(pdfTools).toContain(slug);
    }
  });

  it("requires every word to match", () => {
    expect(search("merge passport")).toEqual([]);
  });

  it("returns nothing for unrelated text", () => {
    expect(search("spreadsheet")).toEqual([]);
  });
});
