import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";

interface LogoMarkProps {
  className?: string;
}

/** The DocPicTools mark: a document with a folded corner and a picture inside. */
export function LogoMark({ className }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("size-8 shrink-0", className)}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path
        d="M10 7.5h8.2L23 12.3V23a1.5 1.5 0 0 1-1.5 1.5h-11.5A1.5 1.5 0 0 1 8.5 23V9A1.5 1.5 0 0 1 10 7.5Z"
        className="fill-primary-foreground"
      />
      <path d="M18 7.5V11a1.3 1.3 0 0 0 1.3 1.3H23" className="fill-primary-foreground/70" />
      <path d="m11 21.5 3.2-4.2 2.3 2.9 1.6-2 2.9 3.3Z" className="fill-primary" />
      <circle cx="13.2" cy="14.4" r="1.4" className="fill-primary" />
    </svg>
  );
}

interface LogoProps {
  className?: string;
  /** Hide the word mark below the `sm` breakpoint. */
  compact?: boolean;
}

/** Mark plus word mark. Wrap it in a link where needed; it renders no link itself. */
export function Logo({ className, compact = false }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span
        className={cn(
          "text-lg font-semibold tracking-tight text-foreground",
          compact && "sr-only sm:not-sr-only",
        )}
      >
        Doc<span className="text-primary">Pic</span>Tools
        <span className="sr-only"> ({siteConfig.tagline})</span>
      </span>
    </span>
  );
}
