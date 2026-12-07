import { afterEach, describe, expect, it, vi } from "vitest";

import { parseGoogleSiteVerification } from "@/config/site";
import { verificationMetadata } from "@/lib/seo/verification";

// Shaped like a Search Console token; not a real one.
const TOKEN = "AbC123_test-token-Xyz789_0123456789abcdefghi";

describe("parseGoogleSiteVerification", () => {
  it("accepts a token, trimming spaces", () => {
    expect(parseGoogleSiteVerification(`  ${TOKEN}  `)).toBe(TOKEN);
  });

  it("extracts the token when the whole meta tag is pasted", () => {
    expect(
      parseGoogleSiteVerification(`<meta name="google-site-verification" content="${TOKEN}" />`),
    ).toBe(TOKEN);
  });

  it("rejects empty and malformed values", () => {
    for (const bad of [
      undefined,
      "",
      "   ",
      "short",
      "has spaces in it ok",
      "<script>x</script>",
    ]) {
      expect(parseGoogleSiteVerification(bad), String(bad)).toBeNull();
    }
  });
});

describe("verificationMetadata", () => {
  it("omits verification when no token is configured", () => {
    expect(verificationMetadata(null)).toEqual({});
    expect("verification" in verificationMetadata(null)).toBe(false);
  });

  it("adds the Google token when configured", () => {
    expect(verificationMetadata(TOKEN)).toEqual({ verification: { google: TOKEN } });
  });
});

describe("NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  async function loadSiteConfig(value: string) {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION", value);
    vi.resetModules();
    return (await import("@/config/site")).siteConfig;
  }

  it("produces no verification metadata when the variable is empty", async () => {
    const site = await loadSiteConfig("");
    expect(site.googleSiteVerification).toBeNull();
    expect(verificationMetadata(site.googleSiteVerification)).toEqual({});
  });

  it("produces verification metadata when the variable is set", async () => {
    const site = await loadSiteConfig(TOKEN);
    expect(verificationMetadata(site.googleSiteVerification)).toEqual({
      verification: { google: TOKEN },
    });
  });
});
