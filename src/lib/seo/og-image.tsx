import { ImageResponse } from "next/og";

import { ogImageSize } from "@/lib/seo/og-constants";

export { ogImageContentType, ogImageSize } from "@/lib/seo/og-constants";

/** Brand colours from globals.css (primary is Tailwind's blue-600). */
const colors = {
  primary: "#2563eb",
  soft: "#eff6ff",
  text: "#111827",
  muted: "#4b5563",
  border: "#dbeafe",
};

interface OgImageContent {
  /** Small line above the title, e.g. the category. */
  eyebrow: string;
  title: string;
  description: string;
}

/**
 * Renders a page's social image: the logo, what the page is for, and the
 * privacy promise. Built at build time with the default font, so no network
 * request is needed.
 */
export function renderOgImage({ eyebrow, title, description }: OgImageContent): ImageResponse {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        background: `linear-gradient(135deg, #ffffff 0%, #ffffff 55%, ${colors.soft} 100%)`,
        color: colors.text,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <svg width="72" height="72" viewBox="0 0 32 32">
          <rect width="32" height="32" rx="8" fill={colors.primary} />
          <path
            d="M10 7.5h8.2L23 12.3V23a1.5 1.5 0 0 1-1.5 1.5h-11.5A1.5 1.5 0 0 1 8.5 23V9A1.5 1.5 0 0 1 10 7.5Z"
            fill="#ffffff"
          />
          <path d="M18 7.5V11a1.3 1.3 0 0 0 1.3 1.3H23" fill="#ffffffb3" />
          <path d="m11 21.5 3.2-4.2 2.3 2.9 1.6-2 2.9 3.3Z" fill={colors.primary} />
          <circle cx="13.2" cy="14.4" r="1.4" fill={colors.primary} />
        </svg>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700, letterSpacing: -1 }}>
          <span>Doc</span>
          <span style={{ color: colors.primary }}>Pic</span>
          <span>Tools</span>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", maxWidth: 1000 }}>
        <div
          style={{
            display: "flex",
            fontSize: 28,
            fontWeight: 600,
            color: colors.primary,
            textTransform: "uppercase",
            letterSpacing: 2,
          }}
        >
          {eyebrow}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 16,
            fontSize: title.length > 32 ? 64 : 76,
            fontWeight: 700,
            lineHeight: 1.08,
            letterSpacing: -2,
          }}
        >
          {title}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 24,
            fontSize: 32,
            lineHeight: 1.35,
            color: colors.muted,
          }}
        >
          {description}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignSelf: "flex-start",
          padding: "12px 24px",
          borderRadius: 999,
          border: `2px solid ${colors.border}`,
          background: "#ffffff",
          fontSize: 26,
          color: colors.muted,
        }}
      >
        Free · No sign-up · Your files stay on your device
      </div>
    </div>,
    { ...ogImageSize },
  );
}
