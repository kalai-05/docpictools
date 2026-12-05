"use client";

import { ArrowRight, Film, LoaderCircle, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/files/validation";
import { type OutputMimeType } from "@/lib/image/compress-core";
import { sameOutputType, sourceFormatLabels, type SourceInfo } from "@/lib/image/convert-core";

export interface SourceItem {
  id: string;
  file: File;
  /** Null while the file is being checked. */
  info: SourceInfo | null;
  thumbnailUrl: string | null;
}

interface SourceListProps {
  items: readonly SourceItem[];
  outputType: OutputMimeType;
  onRemove: (id: string) => void;
  disabled?: boolean;
}

const outputNames: Record<OutputMimeType, string> = {
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "image/webp": "WebP",
};

export function SourceList({ items, outputType, onRemove, disabled = false }: SourceListProps) {
  return (
    <ul className="divide-y rounded-xl border" aria-label="Images to convert">
      {items.map((item) => {
        const { info } = item;
        const same = info ? sameOutputType[info.format] === outputType : false;
        const fillsTransparency = info?.mayBeTransparent && outputType === "image/jpeg";
        return (
          <li key={item.id} className="flex items-center gap-3 p-3">
            <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[conic-gradient(var(--color-muted)_25%,transparent_0_50%,var(--color-muted)_0_75%,transparent_0)] bg-[length:12px_12px] ring-1 ring-border">
              {item.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- local blob URL thumbnail
                <img
                  src={item.thumbnailUrl}
                  alt=""
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <LoaderCircle
                  className="size-5 animate-spin text-muted-foreground"
                  aria-hidden="true"
                />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{item.file.name}</p>
              <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                {info ? (
                  <>
                    <span>{sourceFormatLabels[info.format]}</span>
                    <ArrowRight className="size-3" aria-label="to" />
                    <span className="font-medium text-foreground">{outputNames[outputType]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatBytes(item.file.size)}</span>
                  </>
                ) : (
                  <span>Checking…</span>
                )}
              </p>
              {info && (info.animated || same || fillsTransparency) ? (
                <p className="mt-1 flex flex-wrap gap-1.5">
                  {info.animated ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-xs font-medium text-warning">
                      <Film className="size-3" aria-hidden="true" />
                      Animated: first frame only
                    </span>
                  ) : null}
                  {fillsTransparency ? (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      Transparency gets the background colour
                    </span>
                  ) : null}
                  {same ? (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      Already {outputNames[outputType]}: it will be saved again
                    </span>
                  ) : null}
                </p>
              ) : null}
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => onRemove(item.id)}
              disabled={disabled}
              aria-label={`Remove ${item.file.name}`}
            >
              <X aria-hidden="true" />
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
