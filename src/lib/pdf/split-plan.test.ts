import { describe, expect, it } from "vitest";

import { defaultRanges, MAX_SPLIT_FILES, planSplit, type SplitInputs } from "@/lib/pdf/split-plan";

const base: SplitInputs = { mode: "extract", selection: "", every: "2", ranges: "" };

describe("planSplit", () => {
  it("extract: one file with the unique pages in document order", () => {
    expect(planSplit({ ...base, selection: "5, 1-2, 2" }, 9)).toEqual({
      ok: true,
      groups: [[1, 2, 5]],
    });
    expect(planSplit(base, 9)).toMatchObject({ ok: false, empty: true });
    expect(planSplit({ ...base, selection: "12" }, 9)).toMatchObject({
      ok: false,
      error: /no page 12/,
    });
  });

  it("single: one file per page", () => {
    expect(planSplit({ ...base, mode: "single" }, 3)).toEqual({
      ok: true,
      groups: [[1], [2], [3]],
    });
  });

  it("every: fixed-size chunks, needing more than one file", () => {
    expect(planSplit({ ...base, mode: "every", every: "2" }, 5)).toEqual({
      ok: true,
      groups: [[1, 2], [3, 4], [5]],
    });
    expect(planSplit({ ...base, mode: "every", every: "5" }, 5)).toMatchObject({
      ok: false,
      error: /below 5/,
    });
    expect(planSplit({ ...base, mode: "every", every: "0" }, 5)).toMatchObject({ ok: false });
    expect(planSplit({ ...base, mode: "every", every: "1.5" }, 5)).toMatchObject({ ok: false });
  });

  it("ranges: one file per range, in typed order, overlaps allowed", () => {
    expect(planSplit({ ...base, mode: "ranges", ranges: "4-, 1-2, 2" }, 5)).toEqual({
      ok: true,
      groups: [[4, 5], [1, 2], [2]],
    });
  });

  it("limits the number of files", () => {
    expect(planSplit({ ...base, mode: "single" }, MAX_SPLIT_FILES + 1)).toMatchObject({
      ok: false,
      error: /maximum is 1,000/,
    });
  });
});

describe("defaultRanges", () => {
  it("cuts the PDF in half", () => {
    expect(defaultRanges(10)).toBe("1-5, 6-10");
    expect(defaultRanges(3)).toBe("1-2, 3");
    expect(defaultRanges(2)).toBe("1, 2");
  });
});
