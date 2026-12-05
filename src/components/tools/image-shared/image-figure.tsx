import { type ReactNode } from "react";

import { cn } from "@/lib/utils";

interface ImageFigureProps {
  /** Object URL of the image. */
  src: string;
  label: string;
  /** Alt text describing the image for screen readers. */
  alt: string;
  details: ReactNode;
  badge?: ReactNode;
  className?: string;
  onLoad?: (image: HTMLImageElement) => void;
}

/**
 * Preview of a local image (a blob: URL) with its details. A checkerboard
 * shows through transparent areas, so transparency is visible.
 */
export function ImageFigure({
  src,
  label,
  alt,
  details,
  badge,
  className,
  onLoad,
}: ImageFigureProps) {
  return (
    <figure className={cn("flex flex-col rounded-2xl border bg-card shadow-card", className)}>
      <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <span className="text-sm font-semibold text-foreground">{label}</span>
        {badge}
      </div>
      <div className="flex aspect-[4/3] items-center justify-center bg-[conic-gradient(var(--color-muted)_25%,transparent_0_50%,var(--color-muted)_0_75%,transparent_0)] bg-[length:16px_16px] p-3">
        {/* next/image can't optimise local blob: URLs, so a plain img is correct here. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          className="max-h-full max-w-full rounded-md object-contain"
          onLoad={(event) => onLoad?.(event.currentTarget)}
        />
      </div>
      <figcaption className="px-4 py-3 text-sm text-muted-foreground">{details}</figcaption>
    </figure>
  );
}
