"use client";

import { Progress } from "@base-ui/react/progress";
import { LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ProcessingProgressProps {
  /** What is happening, e.g. "Compressing image". */
  label: string;
  /** 0 to 100. Leave undefined (or null) when progress can't be measured. */
  value?: number | null;
  /** Secondary line such as the file name or "File 2 of 5". */
  detail?: string;
  /** Shows a Cancel button when provided. */
  onCancel?: () => void;
  className?: string;
}

/**
 * Progress for in-browser processing. Base UI's Progress exposes the
 * progressbar role with aria-valuenow, and is announced as busy while
 * indeterminate. The percentage is also shown as text.
 */
export function ProcessingProgress({
  label,
  value,
  detail,
  onCancel,
  className,
}: ProcessingProgressProps) {
  const clamped = value == null ? null : Math.min(100, Math.max(0, value));

  return (
    <div className={cn("rounded-2xl border bg-card p-5 shadow-card sm:p-6", className)}>
      <Progress.Root value={clamped} className="flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <Progress.Label className="block text-sm font-semibold text-foreground">
              {label}
            </Progress.Label>
            {detail ? (
              <p className="mt-0.5 truncate text-sm text-muted-foreground">{detail}</p>
            ) : null}
          </div>
          {clamped != null ? (
            <Progress.Value className="text-sm font-medium text-foreground tabular-nums" />
          ) : (
            <span className="text-sm text-muted-foreground">Working…</span>
          )}
        </div>
        <Progress.Track className="h-2 overflow-hidden rounded-full bg-muted">
          <Progress.Indicator className="rounded-full bg-primary transition-[width] duration-300 ease-out data-indeterminate:w-full data-indeterminate:animate-pulse data-indeterminate:bg-primary/50" />
        </Progress.Track>
      </Progress.Root>
      <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          Keep this tab open. Your file is being processed on this device.
        </p>
        {onCancel ? (
          <Button
            variant="outline"
            size="sm"
            onClick={onCancel}
            className="self-start sm:self-auto"
          >
            Cancel
          </Button>
        ) : null}
      </div>
    </div>
  );
}
