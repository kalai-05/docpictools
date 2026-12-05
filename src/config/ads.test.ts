import { describe, expect, it } from "vitest";

import { parseAdClient, parseAdSlot, publisherId } from "@/config/ads";

describe("AdSense configuration", () => {
  it("accepts only well-formed publisher IDs", () => {
    expect(parseAdClient(" ca-pub-1234567890123456 ")).toBe("ca-pub-1234567890123456");
    for (const bad of [
      undefined,
      "",
      "pub-1234567890123456",
      "ca-pub-123",
      "ca-pub-12345678901234567",
      "ca-pub-XXXXXXXXXXXXXXXX",
      "ca-pub-0000000000000000",
      "ca-pub-1111111111111111",
    ]) {
      expect(parseAdClient(bad), String(bad)).toBeNull();
    }
  });

  it("accepts only numeric slot IDs", () => {
    expect(parseAdSlot("1234567890")).toBe("1234567890");
    for (const bad of [undefined, "", "abc", "12 34", "0000000000", "123"]) {
      expect(parseAdSlot(bad), String(bad)).toBeNull();
    }
  });

  it("writes the ads.txt publisher ID without the ca- prefix", () => {
    expect(publisherId("ca-pub-1234567890123456")).toBe("pub-1234567890123456");
  });
});
