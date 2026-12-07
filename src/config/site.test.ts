import { describe, expect, it } from "vitest";

import { parseContactPhone } from "@/config/site";

describe("parseContactPhone", () => {
  it("accepts international numbers and builds a tel: link", () => {
    expect(parseContactPhone(" +44 20 7946 0000 ")).toEqual({
      display: "+44 20 7946 0000",
      href: "tel:+442079460000",
    });
    expect(parseContactPhone("(020) 7946-0000")?.href).toBe("tel:02079460000");
  });

  it("rejects empty and malformed values", () => {
    for (const bad of [
      undefined,
      "",
      "   ",
      "12345",
      "call me",
      "+1 555 abc 1234",
      "+1234567890123456",
    ]) {
      expect(parseContactPhone(bad), String(bad)).toBeNull();
    }
  });
});
