import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { NextRequest } from "next/server";
import {
  getRewrittenUrl,
  isRewrite,
  unstable_doesMiddlewareMatch,
} from "next/experimental/testing/server";
import { describe, expect, it } from "vitest";

import { categoryOrder, getToolPath, tools } from "@/config/tools";
import { config, isKnownPath, proxy, STATIC_TOP_LEVEL } from "@/proxy";

const run = (path: string) => proxy(new NextRequest(`https://example.com${path}`));

/** The URL segment each entry in src/app serves at the top level, if any. */
function topLevelUrls(): string[] {
  const urls: string[] = [];
  for (const entry of readdirSync(join(process.cwd(), "src/app"), { withFileTypes: true })) {
    const { name } = entry;
    if (entry.isDirectory()) {
      // Only folders with their own page or route handler are URLs (not /tools,
      // dynamic segments or groups).
      const dir = join(process.cwd(), "src/app", name);
      const isRoute = existsSync(join(dir, "page.tsx")) || existsSync(join(dir, "route.ts"));
      if (isRoute && !name.startsWith("[") && !name.startsWith("(")) urls.push(name);
      continue;
    }
    if (name === "robots.ts") urls.push("robots.txt");
    else if (name === "sitemap.ts") urls.push("sitemap.xml");
    else if (/^(opengraph-image|twitter-image)\.tsx?$/.test(name)) urls.push(name.split(".")[0]!);
    else if (/^(favicon\.ico|icon\.\w+|apple-icon\.\w+)$/.test(name)) urls.push(name);
  }
  return urls;
}

describe("proxy matcher", () => {
  it("covers /tools, the tool categories and single-segment paths", () => {
    expect([...config.matcher].sort()).toEqual(
      [
        "/tools/:path*",
        "/:segment",
        ...categoryOrder.map((category) => `/${category}/:path*`),
      ].sort(),
    );
  });

  it("runs on tool, category and top-level paths, but not the home page or assets", () => {
    for (const url of ["/image", "/tools/pdf-merger", "/about", "/nope", "/sitemap.xml"]) {
      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true);
    }
    for (const url of ["/", "/_next/static/x.js", "/_next/image"]) {
      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false);
    }
  });
});

describe("proxy", () => {
  it("lets every category and tool page through", () => {
    for (const category of categoryOrder) expect(isRewrite(run(`/${category}`))).toBe(false);
    for (const tool of tools) {
      const response = run(getToolPath(tool));
      expect(isRewrite(response)).toBe(false);
      expect(response.status).toBe(200);
    }
  });

  it("lets every top-level page and metadata file in src/app through", () => {
    const urls = topLevelUrls();
    expect(urls).toContain("about");
    expect(urls).toContain("sitemap.xml");
    expect(urls).toContain("ads.txt");
    for (const url of urls) {
      expect(STATIC_TOP_LEVEL.has(url), `${url} missing from STATIC_TOP_LEVEL`).toBe(true);
      expect(isRewrite(run(`/${url}`))).toBe(false);
    }
  });

  it("lets social images through", () => {
    for (const path of [
      "/tools/pdf-merger/opengraph-image/card",
      "/tools/pdf-merger/twitter-image/card",
      "/image/opengraph-image/card",
      "/photo/twitter-image/card",
    ]) {
      expect(isKnownPath(path)).toBe(true);
    }
  });

  it.each([
    "/tools",
    "/tools/nope",
    "/tools/pdf-merger/extra",
    "/tools/nope/opengraph-image/card",
    "/tools/pdf-merger/opengraph-image/card/extra",
    "/image/image-compressor",
    "/pdf/x",
    "/nope",
    "/about/extra",
    "/Image",
  ])("returns a 404 for %s", (path) => {
    const response = run(path);
    expect(response.status).toBe(404);
    expect(isRewrite(response)).toBe(true);
    expect(new URL(getRewrittenUrl(response) ?? "").pathname).toBe("/_not-found");
  });
});
