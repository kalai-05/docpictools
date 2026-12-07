import { type Metadata } from "next";

/**
 * The `verification` metadata for Google Search Console, or nothing when no
 * valid token is configured. Spread into the root layout's metadata so the
 * <meta name="google-site-verification"> tag appears on every page.
 */
export function verificationMetadata(google: string | null): Pick<Metadata, "verification"> {
  return google ? { verification: { google } } : {};
}
