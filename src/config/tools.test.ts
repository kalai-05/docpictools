import { describe, expect, it } from "vitest";

import { siteConfig } from "@/config/site";
import { toolContent } from "@/config/tool-content";
import {
  categories,
  categoryOrder,
  getPopularTools,
  getToolPath,
  popularToolSlugs,
  tools,
} from "@/config/tools";

describe("tool registry", () => {
  it("has unique slugs and unique paths", () => {
    const slugs = tools.map((tool) => tool.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const paths = tools.map(getToolPath);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("uses URL-safe slugs", () => {
    for (const tool of tools) expect(tool.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("gives every tool a unique summary and meta description of a sensible length", () => {
    const summaries = tools.map((tool) => tool.summary);
    const descriptions = tools.map((tool) => tool.metaDescription);
    expect(new Set(summaries).size).toBe(tools.length);
    expect(new Set(descriptions).size).toBe(tools.length);
    for (const description of descriptions) {
      expect(description.length).toBeGreaterThanOrEqual(100);
      expect(description.length).toBeLessThanOrEqual(165);
    }
  });

  it("places every tool in a known category, and every category has tools", () => {
    for (const tool of tools) expect(categoryOrder).toContain(tool.category);
    for (const category of categoryOrder) {
      expect(categories[category].slug).toBe(category);
      expect(tools.some((tool) => tool.category === category)).toBe(true);
    }
  });

  it("points every category guide entry at a working tool", () => {
    for (const category of categoryOrder) {
      const guide = categories[category].guide;
      expect(guide.length, category).toBeGreaterThanOrEqual(3);
      for (const entry of guide) {
        expect(tools.find((tool) => tool.slug === entry.slug)?.status, entry.slug).toBe(
          "available",
        );
      }
    }
  });

  it("resolves every popular tool slug to a tool, in order", () => {
    expect(getPopularTools().map((tool) => tool.slug)).toEqual([...popularToolSlugs]);
  });

  it("includes the five popular tools on the home page brief", () => {
    expect(getPopularTools().map((tool) => tool.name)).toEqual([
      "Image Compressor",
      "Image Resizer",
      "JPG to PDF",
      "PDF Merger",
      "Passport Photo Resizer",
    ]);
  });
});

describe("tool page content", () => {
  const working = tools.filter((tool) => tool.status === "available");

  it("exists for every available tool", () => {
    for (const tool of working) expect(toolContent[tool.slug], tool.slug).toBeDefined();
  });

  it("has unique titles and H1s that fit in search results", () => {
    const titles = working.map((tool) => toolContent[tool.slug]!.title);
    const headings = working.map((tool) => toolContent[tool.slug]!.heading);
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(headings).size).toBe(headings.length);
    for (const title of titles) {
      // About 60 characters show in results, including " | DocPicTools".
      expect(`${title} | ${siteConfig.name}`.length, title).toBeLessThanOrEqual(65);
    }
  });

  it("has enough steps and questions to be genuinely useful", () => {
    for (const tool of working) {
      const content = toolContent[tool.slug]!;
      expect(content.steps.length, tool.slug).toBeGreaterThanOrEqual(3);
      expect(content.faq.length, tool.slug).toBeGreaterThanOrEqual(6);
      expect(new Set(content.faq.map((item) => item.question)).size).toBe(content.faq.length);
    }
  });

  it("links related tools that exist, work and aren't the page itself", () => {
    for (const tool of working) {
      const related = toolContent[tool.slug]!.related;
      expect(related.length, tool.slug).toBeGreaterThanOrEqual(2);
      const slugs = related.map((item) => item.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
      for (const slug of slugs) {
        expect(slug).not.toBe(tool.slug);
        expect(tools.find((other) => other.slug === slug)?.status, slug).toBe("available");
      }
    }
  });

  it("links every working tool from at least one other tool page", () => {
    const linked = new Set(
      working.flatMap((tool) => toolContent[tool.slug]!.related.map((item) => item.slug)),
    );
    for (const tool of working) expect(linked.has(tool.slug), tool.slug).toBe(true);
  });
});
