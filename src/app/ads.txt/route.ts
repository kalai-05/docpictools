import { adsConfig, publisherId } from "@/config/ads";

/**
 * ads.txt declares which ad networks may sell ads on this site. It only exists
 * once a publisher ID is configured; f08c47fec0942fa0 is Google's
 * certification authority ID, the same for every AdSense publisher.
 */
export function GET() {
  if (!adsConfig.client) return new Response("Not found", { status: 404 });
  return new Response(`google.com, ${publisherId(adsConfig.client)}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
