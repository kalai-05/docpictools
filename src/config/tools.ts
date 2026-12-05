import { type CategoryDefinition, type ToolCategory, type ToolDefinition } from "@/types/tool";

/**
 * Single source of truth for every tool. Navigation, the home page, search,
 * metadata, tool pages and the sitemap all read from here, so adding a tool is
 * one entry. Set `status: "available"` only once its processing works.
 */
export const tools: readonly ToolDefinition[] = [
  {
    slug: "image-compressor",
    category: "image",
    name: "Image Compressor",
    summary: "Reduce the file size of JPG, PNG and WebP images while keeping them sharp.",
    metaDescription:
      "Compress JPG, PNG and WebP images online for free. Choose a quality or a target size in KB. Images are compressed in your browser, never uploaded.",
    searchTerms: ["compress", "reduce size", "shrink", "optimize", "smaller", "kb", "jpg", "png"],
    status: "available",
  },
  {
    slug: "image-resizer",
    category: "image",
    name: "Image Resizer",
    summary: "Change image dimensions in pixels or by percentage.",
    metaDescription:
      "Resize JPG, PNG and WebP images to exact pixels, a percentage or social media sizes. Free and private: images are resized in your browser.",
    searchTerms: ["resize", "dimensions", "width", "height", "pixels", "scale", "enlarge"],
    status: "available",
  },
  {
    slug: "image-converter",
    category: "image",
    name: "Image Converter",
    summary: "Convert JPG, PNG, WebP, GIF, BMP and AVIF images to JPG, PNG or WebP.",
    metaDescription:
      "Convert images to JPG, PNG or WebP for free: WebP to JPG, PNG to JPG, AVIF, GIF and BMP too. Batch convert in your browser; nothing is uploaded.",
    searchTerms: [
      "convert",
      "format",
      "jpg to png",
      "png to jpg",
      "webp to jpg",
      "webp to png",
      "avif",
      "gif",
      "bmp",
      "jpeg",
    ],
    status: "available",
  },
  {
    slug: "pdf-merger",
    category: "pdf",
    name: "PDF Merger",
    summary: "Combine several PDF files into one document, in the order you choose.",
    metaDescription:
      "Merge PDF files into one document for free. Put files in any order and keep every page as it is. PDFs are combined in your browser, never uploaded.",
    searchTerms: ["merge", "combine", "join", "append", "pdf", "put together", "one file"],
    status: "available",
  },
  {
    slug: "pdf-splitter",
    category: "pdf",
    name: "PDF Splitter",
    summary: "Extract pages or split a PDF into separate files.",
    metaDescription:
      "Split a PDF into separate files or extract the pages you need, for free. Split by page, every few pages or custom ranges. Your PDF is never uploaded.",
    searchTerms: ["split", "extract pages", "separate", "cut", "pdf", "remove pages", "page range"],
    status: "available",
  },
  {
    slug: "jpg-to-pdf",
    category: "pdf",
    name: "JPG to PDF",
    summary: "Combine JPG, PNG and WebP images into one PDF, in the order you choose.",
    metaDescription:
      "Convert JPG, PNG and WebP images to a PDF for free. Reorder pages, choose A4, Letter or image size, set margins. Images never leave your device.",
    searchTerms: [
      "image to pdf",
      "jpg",
      "jpeg",
      "png",
      "webp",
      "photo to pdf",
      "picture to pdf",
      "convert",
      "scan",
      "combine images",
    ],
    status: "available",
  },
  {
    slug: "passport-photo-resizer",
    category: "photo",
    name: "Passport Photo Resizer",
    summary: "Crop and resize a photo to common passport and ID photo sizes.",
    metaDescription:
      "Crop and resize a photo to 35×45 mm, 2×2 inch or any custom size, with print dpi, background colour and JPEG or PNG output. Free, private, in your browser.",
    searchTerms: ["passport", "visa", "id photo", "35x45", "2x2", "crop", "photo size"],
    status: "available",
  },
];

/** Shown in this order on the home page under "Popular tools". */
export const popularToolSlugs: readonly string[] = [
  "image-compressor",
  "image-resizer",
  "jpg-to-pdf",
  "pdf-merger",
  "passport-photo-resizer",
];

export const categories: Record<ToolCategory, CategoryDefinition> = {
  image: {
    slug: "image",
    name: "Image Tools",
    description: "Compress, resize and convert JPG, PNG and WebP images.",
    metaDescription:
      "Free online image tools to compress, resize and convert JPG, PNG and WebP files. Every image is processed in your browser, never uploaded.",
    guide: [
      {
        need: "My image is too big to email or upload (too many KB or MB)",
        slug: "image-compressor",
      },
      { need: "I need exact dimensions, such as 1080 × 1080 pixels", slug: "image-resizer" },
      {
        need: "I need a different format, such as WebP to JPG or PNG to JPG",
        slug: "image-converter",
      },
      { need: "I want several images in one document to send", slug: "jpg-to-pdf" },
    ],
  },
  pdf: {
    slug: "pdf",
    name: "PDF Tools",
    description: "Merge, split and create PDF documents.",
    metaDescription:
      "Free online PDF tools to merge, split and create PDF documents. Files are handled locally in your browser and never leave your device.",
    guide: [
      { need: "I have several PDFs that should be one file", slug: "pdf-merger" },
      { need: "I only need some pages, or one file per page", slug: "pdf-splitter" },
      { need: "I have photos or scans that need to become a PDF", slug: "jpg-to-pdf" },
    ],
  },
  photo: {
    slug: "photo",
    name: "Photo Tools",
    description: "Prepare photos for passports, IDs and applications.",
    metaDescription:
      "Free online photo tools, including a passport photo resizer. Photos are edited on your device and are never uploaded to a server.",
    guide: [
      {
        need: "I need a photo at a set size, such as 35 × 45 mm or 2 × 2 inches",
        slug: "passport-photo-resizer",
      },
      { need: "An application form limits the photo's file size in KB", slug: "image-compressor" },
      { need: "A form asks for a photo with exact pixel dimensions", slug: "image-resizer" },
      { need: "My photo is in a format the form won't accept", slug: "image-converter" },
    ],
  },
};

export const categoryOrder: readonly ToolCategory[] = ["image", "pdf", "photo"];

export function isToolCategory(value: string): value is ToolCategory {
  return Object.hasOwn(categories, value);
}

export function getCategoryPath(category: ToolCategory): string {
  return `/${category}`;
}

/** Every tool lives at /tools/<slug>, independent of its category. */
export function getToolPath(tool: Pick<ToolDefinition, "slug">): string {
  return `/tools/${tool.slug}`;
}

export function getToolsByCategory(category: ToolCategory): ToolDefinition[] {
  return tools.filter((tool) => tool.category === category);
}

export function getAvailableTools(): ToolDefinition[] {
  return tools.filter((tool) => tool.status === "available");
}

export function getPopularTools(): ToolDefinition[] {
  return popularToolSlugs.flatMap((slug) => tools.find((tool) => tool.slug === slug) ?? []);
}

export function findTool(slug: string): ToolDefinition | undefined {
  return tools.find((tool) => tool.slug === slug);
}
