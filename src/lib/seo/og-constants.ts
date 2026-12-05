import { siteConfig } from "@/config/site";

/** Social sharing images (Open Graph and Twitter/X): 1200 × 630, the size every platform supports. */
export const ogImageSize = { width: 1200, height: 630 } as const;
export const ogImageContentType = "image/png";
/** Alt text of the site-wide image, used by pages without their own. */
export const defaultOgImageAlt = `${siteConfig.name}: free image and PDF tools that run in your browser`;
