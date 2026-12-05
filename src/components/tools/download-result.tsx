"use client";

import { CircleCheck, Download, FileText, RotateCcw } from "lucide-react";
import { useEffect, useId, useRef } from "react";

import { Button } from "@/components/ui/button";
import { downloadBlob } from "@/lib/files/download";
import { formatBytes } from "@/lib/files/validation";
import { cn } from "@/lib/utils";

export interface ResultFile {
  blob: Blob;
  fileName: string;
}

interface DownloadResultProps {
  /** One or more output files. */
  files: readonly ResultFile[];
  title?: string;
  /** Total size of the input, used to show how much smaller (or larger) the result is. */
  originalSize?: number;
  /** All files in one archive (e.g. a ZIP), offered as the main download. */
  archive?: ResultFile;
  /** Shows a "start over" button when provided. */
  onReset?: () => void;
  resetLabel?: string;
  className?: string;
}

/**
 * The finished state of a tool: a success summary and a download button per
 * output file. Focus moves to the heading when it appears, so keyboard and
 * screen reader users land on the result.
 */
export function DownloadResult({
  files,
  title,
  archive,
  originalSize,
  onReset,
  resetLabel = "Process another file",
  className,
}: DownloadResultProps) {
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const totalSize = files.reduce((sum, file) => sum + file.blob.size, 0);
  const isSingle = files.length === 1;
  const [firstFile] = files;

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const heading =
    title ?? (isSingle ? "Your file is ready" : `Your ${files.length} files are ready`);

  return (
    <section
      aria-labelledby={headingId}
      className={cn("rounded-2xl border bg-card p-5 shadow-card sm:p-6", className)}
    >
      <div className="flex items-start gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success">
          <CircleCheck className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2
            id={headingId}
            ref={headingRef}
            tabIndex={-1}
            className="text-lg font-semibold text-foreground outline-none"
          >
            {heading}
          </h2>
          {originalSize ? <SizeComparison before={originalSize} after={totalSize} /> : null}
        </div>
      </div>

      <ul
        className={cn(
          "mt-5 divide-y rounded-xl border",
          files.length > 6 && "max-h-96 overflow-y-auto",
        )}
        aria-label="Files"
      >
        {files.map((file, index) => (
          <li key={`${file.fileName}-${index}`} className="flex items-center gap-3 p-3 sm:p-4">
            <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{file.fileName}</p>
              <p className="text-xs text-muted-foreground">{formatBytes(file.blob.size)}</p>
            </div>
            {!isSingle ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadBlob(file.blob, file.fileName)}
                aria-label={`Download ${file.fileName}`}
              >
                <Download aria-hidden="true" />
                <span className="hidden sm:inline">Download</span>
              </Button>
            ) : null}
          </li>
        ))}
      </ul>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        {archive && !isSingle ? (
          <Button size="lg" onClick={() => downloadBlob(archive.blob, archive.fileName)}>
            <Download aria-hidden="true" />
            Download all as ZIP
            <span className="font-normal opacity-80">({formatBytes(archive.blob.size)})</span>
          </Button>
        ) : null}
        {isSingle && firstFile ? (
          <Button size="lg" onClick={() => downloadBlob(firstFile.blob, firstFile.fileName)}>
            <Download aria-hidden="true" />
            Download
          </Button>
        ) : null}
        {onReset ? (
          <Button variant="outline" size="lg" onClick={onReset}>
            <RotateCcw aria-hidden="true" />
            {resetLabel}
          </Button>
        ) : null}
      </div>
    </section>
  );
}

function SizeComparison({ before, after }: { before: number; after: number }) {
  const change = before > 0 ? Math.round(((before - after) / before) * 100) : 0;
  return (
    <p className="mt-1 text-sm text-muted-foreground">
      {formatBytes(before)} <span aria-hidden="true">→</span>
      <span className="sr-only"> to </span> {formatBytes(after)}
      {change > 0 ? (
        <span className="ml-2 inline-flex rounded-full bg-success-soft px-2 py-0.5 text-xs font-medium text-success">
          {change}% smaller
        </span>
      ) : change < 0 ? (
        <span className="ml-2 inline-flex rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
          {Math.abs(change)}% larger
        </span>
      ) : null}
    </p>
  );
}
