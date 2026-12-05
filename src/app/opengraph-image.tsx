import { defaultOgImageAlt, ogImageContentType, ogImageSize } from "@/lib/seo/og-constants";
import { renderOgImage } from "@/lib/seo/og-image";

export const alt = defaultOgImageAlt;
export const size = ogImageSize;
export const contentType = ogImageContentType;

/** The site-wide social image, used by every page without its own. */
export default function Image() {
  return renderOgImage({
    eyebrow: "Image & PDF tools",
    title: "Free online tools for your images and PDFs",
    description: "Compress, resize and convert images. Merge, split and create PDFs.",
  });
}
