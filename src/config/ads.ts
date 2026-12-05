/**
 * Google AdSense configuration. Ads are off unless a real publisher ID is
 * supplied: no script is loaded, no ads.txt is served and no ad space is
 * reserved. There is deliberately no default or example ID.
 *
 *   NEXT_PUBLIC_ADSENSE_CLIENT       ca-pub- followed by 16 digits
 *   NEXT_PUBLIC_ADSENSE_SLOT_TOOL     ad unit ID for tool pages (digits)
 *
 * A placement without its slot ID renders nothing, even when the client ID is set.
 * Category, home and legal pages have no placement on purpose: there an ad would
 * sit among navigation cards or on pages with little content.
 */

/** Add a placement here, with its own slot variable, to use <AdSlot> elsewhere. */
export type AdPlacement = "tool";

/** Returns the publisher ID if it is well formed, otherwise null. */
export function parseAdClient(raw: string | undefined): string | null {
  const value = raw?.trim();
  if (!value || !/^ca-pub-\d{16}$/.test(value)) return null;
  // All-zero or single-digit IDs are placeholders, not real accounts.
  if (/^ca-pub-(\d)\1{15}$/.test(value)) return null;
  return value;
}

/** Returns the ad unit (slot) ID if it is only digits, otherwise null. */
export function parseAdSlot(raw: string | undefined): string | null {
  const value = raw?.trim();
  return value && /^\d{6,}$/.test(value) && !/^0+$/.test(value) ? value : null;
}

/** "ca-pub-123…" → "pub-123…", the form ads.txt uses. */
export function publisherId(client: string): string {
  return client.replace(/^ca-/, "");
}

const client = parseAdClient(process.env.NEXT_PUBLIC_ADSENSE_CLIENT);

export const adsConfig = {
  /** The validated publisher ID, or null when ads are off. */
  client,
  enabled: client !== null,
  slots: {
    tool: client ? parseAdSlot(process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOOL) : null,
  } satisfies Record<AdPlacement, string | null>,
} as const;
