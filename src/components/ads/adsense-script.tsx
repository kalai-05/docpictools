import { adsConfig } from "@/config/ads";

/**
 * Loads the AdSense library, but only when a valid publisher ID is configured.
 * Rendered by <AdSlot>, not the layout, so pages without an ad unit (legal pages,
 * 404s) load no ad code. React 19 hoists async scripts into <head> and loads each
 * one once, even with several slots on a page.
 */
export function AdSenseScript() {
  if (!adsConfig.client) return null;
  return (
    <script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsConfig.client}`}
      crossOrigin="anonymous"
    />
  );
}
