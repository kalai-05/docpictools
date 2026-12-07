/**
 * Global site configuration. The canonical URL comes from NEXT_PUBLIC_SITE_URL
 * so that metadata, sitemap and robots stay correct per environment.
 */
const FALLBACK_SITE_URL = "http://localhost:3000";

function resolveSiteUrl(): URL {
  const raw = process.env.NEXT_PUBLIC_SITE_URL ?? FALLBACK_SITE_URL;
  try {
    return new URL(raw);
  } catch {
    console.error(`Invalid NEXT_PUBLIC_SITE_URL "${raw}". Falling back to ${FALLBACK_SITE_URL}.`);
    return new URL(FALLBACK_SITE_URL);
  }
}

/** Public contact address. Optional: the contact page adapts when it's not set. */
function resolveContactEmail(): string | null {
  const raw = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  return raw && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw) ? raw : null;
}

/**
 * Google Search Console "HTML tag" verification token. Optional. Accepts the
 * bare token or, if the whole tag was pasted, the content of
 * <meta name="google-site-verification" content="…">. Returns null when the
 * value is empty or doesn't look like a token, so no tag is rendered.
 */
export function parseGoogleSiteVerification(raw: string | undefined): string | null {
  let value = raw?.trim() ?? "";
  const fromTag = /content\s*=\s*["']([^"']*)["']/i.exec(value);
  if (fromTag) value = fromTag[1]!.trim();
  return /^[A-Za-z0-9_-]{10,128}$/.test(value) ? value : null;
}

export const siteConfig = {
  name: "DocPicTools",
  tagline: "Simple. Free. Fast. Private.",
  shortDescription: "Free image and PDF tools that run in your browser",
  description:
    "DocPicTools offers free online image and PDF utilities. Every file is processed locally in your browser, so your documents never leave your device.",
  url: resolveSiteUrl(),
  contactEmail: resolveContactEmail(),
  googleSiteVerification: parseGoogleSiteVerification(
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  ),
  locale: "en_US",
} as const;
