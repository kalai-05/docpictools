import { NextResponse, type NextRequest } from "next/server";

import { findTool, isToolCategory } from "@/config/tools";

/**
 * Returns a real 404 status for URLs that don't exist (for example a mistyped
 * or renamed tool such as /tools/old-name, or /nope).
 *
 * With Cache Components the prerendered shell starts streaming before the page
 * can call notFound(), so the page alone would answer with a 200 status and a
 * noindex tag (a "soft 404"). Checking here, before rendering starts, lets the
 * response carry a proper 404. Single-segment URLs need this too, because the
 * /[category] route would otherwise catch every one of them.
 */
export function proxy(request: NextRequest) {
  if (isKnownPath(request.nextUrl.pathname)) return NextResponse.next();
  // Render the site's not-found page with a 404 status.
  return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
}

/**
 * Top-level URLs other than categories: static pages and root metadata files.
 * Keep in sync with src/app (checked by proxy.test.ts).
 */
export const STATIC_TOP_LEVEL = new Set([
  "about",
  "contact",
  "privacy",
  "terms",
  "disclaimer",
  "design-system",
  "robots.txt",
  "ads.txt",
  "sitemap.xml",
  "favicon.ico",
  "icon.svg",
  "apple-icon.png",
  "opengraph-image",
  "twitter-image",
]);

/** Generated social images below tool and category pages, e.g. /tools/x/opengraph-image/card. */
const IMAGE_ROUTES = new Set(["opengraph-image", "twitter-image"]);

function isImageRoute(rest: string[]): boolean {
  return rest.length >= 1 && rest.length <= 2 && IMAGE_ROUTES.has(rest[0]!);
}

export function isKnownPath(pathname: string): boolean {
  const [first, ...rest] = pathname.split("/").filter(Boolean);
  if (first === undefined) return true; // the home page
  if (first === "tools") {
    const [slug, ...below] = rest;
    if (slug === undefined || findTool(slug) === undefined) return false;
    return below.length === 0 || isImageRoute(below);
  }
  if (isToolCategory(first)) return rest.length === 0 || isImageRoute(rest);
  return rest.length === 0 && STATIC_TOP_LEVEL.has(first);
}

export const config = {
  // Tool and category paths, plus every single-segment path (which the
  // /[category] route would otherwise catch). Keep categories in sync with
  // `categoryOrder` (checked by proxy.test.ts).
  matcher: ["/tools/:path*", "/image/:path*", "/pdf/:path*", "/photo/:path*", "/:segment"],
};
