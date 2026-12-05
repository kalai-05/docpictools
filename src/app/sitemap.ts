import { type MetadataRoute } from "next";

import { companyLinks, legalLinks } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { categoryOrder, getAvailableTools, getCategoryPath, getToolPath } from "@/config/tools";

/**
 * Lists indexable pages only. Planned tools have a page but are noindex until
 * they work, so they are left out here too.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    ...categoryOrder.map(getCategoryPath),
    ...getAvailableTools().map(getToolPath),
    ...companyLinks.map((link) => link.href),
    ...legalLinks.map((link) => link.href),
  ];

  return [...new Set(paths)].map((path) => ({
    url: new URL(path, siteConfig.url).toString(),
  }));
}
