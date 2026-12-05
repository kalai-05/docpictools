import { describe, expect, it } from "vitest";

import { describePageSize } from "@/lib/pdf/paper-size";

describe("describePageSize", () => {
  it("names common paper sizes and orientation", () => {
    expect(describePageSize({ width: 595.28, height: 841.89 })).toBe("A4 portrait");
    expect(describePageSize({ width: 842, height: 595 })).toBe("A4 landscape");
    expect(describePageSize({ width: 612, height: 792 })).toBe("Letter portrait");
    expect(describePageSize({ width: 1008, height: 612 })).toBe("Legal landscape");
  });

  it("gives millimetres for other sizes", () => {
    expect(describePageSize({ width: 300, height: 500 })).toBe("106 × 176 mm");
  });
});
