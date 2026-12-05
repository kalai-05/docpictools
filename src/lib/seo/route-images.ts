import { categories, findTool, isToolCategory } from "@/config/tools";
import { ogImageContentType, ogImageSize, renderOgImage } from "@/lib/seo/og-image";

/*
 * Social images for tool and category pages, shared by their
 * opengraph-image and twitter-image routes. Each page gets its own image and
 * alt text, describing that tool or category.
 */

const imageMeta = (alt: string) => [
  { id: "card", alt, size: ogImageSize, contentType: ogImageContentType },
];

export function toolImageMetadata(slug: string) {
  const tool = findTool(slug);
  return tool ? imageMeta(`${tool.name}: ${tool.summary}`) : [];
}

export function renderToolImage(slug: string) {
  const tool = findTool(slug);
  if (!tool) return new Response("Not found", { status: 404 });
  return renderOgImage({
    eyebrow: categories[tool.category].name,
    title: tool.name,
    description: tool.summary,
  });
}

export function categoryImageMetadata(category: string) {
  return isToolCategory(category)
    ? imageMeta(`${categories[category].name}: ${categories[category].description}`)
    : [];
}

export function renderCategoryImage(category: string) {
  if (!isToolCategory(category)) return new Response("Not found", { status: 404 });
  const definition = categories[category];
  return renderOgImage({
    eyebrow: "Free online",
    title: definition.name,
    description: definition.description,
  });
}
