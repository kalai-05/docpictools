"use client";

import { Check } from "lucide-react";

import { type PageSize } from "@/lib/pdf/merge-pdfs";
import { cn } from "@/lib/utils";

interface PageOverviewProps {
  pages: readonly PageSize[];
  /**
   * "select": tiles are toggle buttons for choosing pages.
   * "parts": tiles show which output file each page goes into.
   */
  variant: "select" | "parts";
  /** Selected pages (select variant). */
  selected?: ReadonlySet<number>;
  onToggle?: (page: number) => void;
  /** For each page, the 1-based file it goes into, or undefined (parts variant). */
  partOf?: ReadonlyMap<number, number>;
  disabled?: boolean;
}

/** Tile drawn in the page's shape, so landscape and odd-sized pages stand out. */
function Shape({ size, className }: { size: PageSize; className?: string }) {
  const ratio = size.width / size.height;
  const height = ratio >= 1 ? 40 / ratio : 52;
  const width = ratio >= 1 ? 40 : 52 * ratio;
  return (
    <span
      className={cn("rounded-[3px] border", className)}
      style={{ width: Math.max(14, width), height: Math.max(14, height) }}
    />
  );
}

/**
 * A grid with one tile per page. Real page previews would need a PDF renderer;
 * the tile shows each page's number and shape instead.
 */
export function PageOverview({
  pages,
  variant,
  selected,
  onToggle,
  partOf,
  disabled = false,
}: PageOverviewProps) {
  const grid = "grid grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-2";

  if (variant === "select") {
    return (
      <div role="group" aria-label="Pages: select the pages to extract" className={grid}>
        {pages.map((size, index) => {
          const page = index + 1;
          const isSelected = selected?.has(page) ?? false;
          return (
            <button
              key={page}
              type="button"
              aria-pressed={isSelected}
              aria-label={`Page ${page}`}
              disabled={disabled}
              onClick={() => onToggle?.(page)}
              className={cn(
                "relative flex h-20 flex-col items-center justify-center gap-1 rounded-lg border bg-card text-xs font-medium text-muted-foreground transition-colors",
                "hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none disabled:opacity-50",
                isSelected && "border-primary bg-primary-soft text-primary",
              )}
            >
              <Shape
                size={size}
                className={isSelected ? "border-primary bg-background" : "bg-surface"}
              />
              <span className="tabular-nums">{page}</span>
              {isSelected ? (
                <Check
                  className="absolute top-1 right-1 size-3.5 text-primary"
                  aria-hidden="true"
                />
              ) : null}
            </button>
          );
        })}
      </div>
    );
  }

  // Decorative: the plan is also described in text next to it.
  return (
    <div className={grid} aria-hidden="true">
      {pages.map((size, index) => {
        const page = index + 1;
        const part = partOf?.get(page);
        const included = part !== undefined;
        const alternate = included && part % 2 === 0;
        return (
          <div
            key={page}
            className={cn(
              "flex h-20 flex-col items-center justify-center gap-1 rounded-lg border text-xs",
              included
                ? alternate
                  ? "border-info/30 bg-info-soft text-foreground"
                  : "border-primary/30 bg-primary-soft text-foreground"
                : "border-dashed bg-card text-muted-foreground opacity-60",
            )}
          >
            <Shape size={size} className="bg-background" />
            <span className="tabular-nums">{page}</span>
            <span className="text-[10px] leading-none text-muted-foreground">
              {included ? `File ${part}` : "Not included"}
            </span>
          </div>
        );
      })}
    </div>
  );
}
