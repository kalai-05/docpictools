import { type Metadata } from "next";

import { siteConfig } from "@/config/site";
import { defaultOgImageAlt, ogImageSize } from "@/lib/seo/og-constants";
import { categories, getCategoryPath, getToolPath } from "@/config/tools";
import { type ToolCategory, type ToolDefinition } from "@/types/tool";

interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  /** Use the title as-is instead of appending " | DocPicTools". */
  absoluteTitle?: boolean;
  /** Keep the page out of search results (it can still be visited). */
  noIndex?: boolean;
  /**
   * The page has its own opengraph-image and twitter-image routes. Explicit
   * images here would override them, so the site-wide image is left out.
   */
  ownImage?: boolean;
}

/** Builds metadata with a canonical URL and Open Graph/Twitter tags for one page. */
export function createPageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
  noIndex = false,
  ownImage = false,
}: PageMetadataInput): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${siteConfig.name}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      type: "website",
      // The site-wide image, for pages without their own (a child segment's
      // openGraph replaces the parent's, images included).
      ...(ownImage
        ? {}
        : { images: [{ url: "/opengraph-image", ...ogImageSize, alt: defaultOgImageAlt }] }),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      ...(ownImage ? {} : { images: [{ url: "/twitter-image", alt: defaultOgImageAlt }] }),
    },
    ...(noIndex ? { robots: { index: false, follow: true } } : {}),
  };
}

/**
 * Each tool's metadata comes from its registry entry. Planned tools are
 * noindex until they work, so search engines never send people to a tool that
 * can't do the job yet.
 */
export function createToolMetadata(tool: ToolDefinition, title?: string): Metadata {
  return createPageMetadata({
    title: title ?? `${tool.name}: Free, Private and Online`,
    description: tool.metaDescription,
    path: getToolPath(tool),
    noIndex: tool.status !== "available",
    ownImage: true,
  });
}

export function createCategoryMetadata(category: ToolCategory): Metadata {
  const definition = categories[category];
  return createPageMetadata({
    title: `Free Online ${definition.name}`,
    description: definition.metaDescription,
    path: getCategoryPath(category),
    ownImage: true,
  });
}
