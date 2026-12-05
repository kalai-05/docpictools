"use client";

import { useEffect, useRef } from "react";

import { AdSenseScript } from "@/components/ads/adsense-script";
import { adsConfig, type AdPlacement } from "@/config/ads";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface AdSlotProps {
  placement: AdPlacement;
  className?: string;
}

/**
 * One responsive AdSense unit. Renders nothing unless both the publisher ID and
 * this placement's slot ID are configured, so there are never fake or empty ads.
 *
 * Placement rules (see docs/ADSENSE.md):
 * - only in content sections, never inside a tool's workspace or next to its
 *   download or action buttons;
 * - always labelled "Advertisement" and visually separate from the tools;
 * - space is reserved to avoid layout shift, and the unit is hidden if Google
 *   has no ad to show.
 */
export function AdSlot({ placement, className }: AdSlotProps) {
  const slot = adsConfig.slots[placement];
  const ref = useRef<HTMLModElement>(null);

  useEffect(() => {
    const ins = ref.current;
    // Strict Mode runs effects twice; only request an ad for an empty unit.
    if (!ins || ins.dataset.adsbygoogleStatus) return;
    try {
      (window.adsbygoogle ??= []).push({});
    } catch {
      // Ad blockers and network errors must never break the page.
    }
  }, []);

  if (!adsConfig.client || !slot) return null;

  return (
    <aside aria-label="Advertisement" className={cn("ad-slot mx-auto w-full max-w-3xl", className)}>
      <AdSenseScript />
      <p className="mb-2 text-center text-xs tracking-wide text-muted-foreground uppercase">
        Advertisement
      </p>
      <ins
        ref={ref}
        className="adsbygoogle block min-h-[250px]"
        data-ad-client={adsConfig.client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
        {...(process.env.NODE_ENV === "production" ? {} : { "data-adtest": "on" })}
      />
    </aside>
  );
}
