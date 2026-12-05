export type ToolCategory = "image" | "pdf" | "photo";

/**
 * `available`: the tool works. Its page is indexed and listed in the sitemap.
 * `planned`: the tool page exists and explains the tool, but processing is not
 * built yet. The page is marked noindex and left out of the sitemap, and it
 * never shows upload or action buttons.
 */
export type ToolStatus = "available" | "planned";

export interface ToolDefinition {
  /** URL segment, e.g. "image-compressor" becomes /tools/image-compressor */
  slug: string;
  category: ToolCategory;
  name: string;
  /** One sentence, used on cards. Must be unique per tool. */
  summary: string;
  /** Unique meta description (roughly 120 to 160 characters). */
  metaDescription: string;
  /**
   * Extra words people might type into the site search, such as "shrink" for
   * the compressor. Used only for on-site search, never in page metadata.
   */
  searchTerms: readonly string[];
  status: ToolStatus;
}

export interface CategoryDefinition {
  slug: ToolCategory;
  /** Display name, e.g. "Image Tools". */
  name: string;
  /** One or two sentences shown on category cards and the category page. */
  description: string;
  metaDescription: string;
  /**
   * "Which tool do I need?": common needs, each pointing to the tool that
   * solves it (which may be in another category).
   */
  guide: readonly { need: string; slug: string }[];
}
