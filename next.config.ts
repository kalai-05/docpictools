import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

/*
 * Canonical URLs, the sitemap, robots.txt and social images all use
 * NEXT_PUBLIC_SITE_URL. On Vercel, fall back to the project's production
 * domain; anywhere else a production build without it would point every
 * canonical URL at localhost, so say so loudly.
 */
if (!process.env.NEXT_PUBLIC_SITE_URL && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
  process.env.NEXT_PUBLIC_SITE_URL = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
}

const config = (phase: string): NextConfig => {
  if (phase === PHASE_PRODUCTION_BUILD && !process.env.NEXT_PUBLIC_SITE_URL) {
    console.warn(
      "\n⚠ NEXT_PUBLIC_SITE_URL is not set: canonical URLs, sitemap.xml and robots.txt will use http://localhost:3000. Set it to the public site URL before deploying.\n",
    );
  }
  const siteVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();
  if (
    phase === PHASE_PRODUCTION_BUILD &&
    siteVerification &&
    !/^[A-Za-z0-9_-]{10,128}$/.test(siteVerification) &&
    !/content\s*=/i.test(siteVerification)
  ) {
    console.warn(
      "\n⚠ NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION doesn't look like a Search Console token, so no verification tag is added. Use the content value of the HTML tag.\n",
    );
  }
  const adClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim();
  if (phase === PHASE_PRODUCTION_BUILD && adClient && !/^ca-pub-\d{16}$/.test(adClient)) {
    console.warn(
      `\n⚠ NEXT_PUBLIC_ADSENSE_CLIENT "${adClient}" is not a publisher ID (ca-pub- followed by 16 digits). Ads stay off.\n`,
    );
  }
  if (phase === PHASE_PRODUCTION_BUILD && adClient && !process.env.NEXT_PUBLIC_CONTACT_EMAIL) {
    console.warn(
      "\n⚠ Ads are configured but NEXT_PUBLIC_CONTACT_EMAIL is not set, so the contact page has no way to reach you. Set it before applying to AdSense.\n",
    );
  }
  return nextConfig;
};

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  reactStrictMode: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default config;
