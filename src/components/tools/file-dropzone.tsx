"use client";

import { Upload } from "lucide-react";
import { useId, useRef, useState, type ChangeEvent, type DragEvent } from "react";

import { Alert } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import {
  ACCEPT_ATTRIBUTE,
  ACCEPTED_FORMAT_LABELS,
  MAX_FILE_SIZE_BYTES,
  formatBytes,
  validateFile,
  type FileKind,
} from "@/lib/files/validation";
import { cn } from "@/lib/utils";

export interface FileRejection {
  fileName: string;
  reason: string;
}

interface FileDropzoneProps {
  kind: FileKind;
  /** Called with every file that passed validation (never empty). */
  onFilesAccepted: (files: File[]) => void;
  /** Called with files that failed validation, in addition to the inline message. */
  onFilesRejected?: (rejections: FileRejection[]) => void;
  multiple?: boolean;
  /** Only used with `multiple`. Extra files beyond this are rejected. */
  maxFiles?: number;
  maxSizeBytes?: number;
  disabled?: boolean;
  /** Overrides the default heading, e.g. "Drop your PDFs here". */
  title?: string;
  /** Overrides the hint under the button (accepted formats and limits). */
  hint?: string;
  /** Reason shown for files beyond `maxFiles`. */
  maxFilesMessage?: string;
  /** Limit on the combined size of all files, including ones already added. */
  totalBytes?: { used: number; max: number };
  /** A shorter, single-row zone, e.g. for adding more files to a list. */
  compact?: boolean;
  /**
   * Show rejected files in an alert under the zone (default). Turn off when the
   * parent shows `onFilesRejected` itself, e.g. because accepting files
   * replaces the dropzone and its alert would disappear with it.
   */
  showRejections?: boolean;
  className?: string;
}

/**
 * File picker with drag and drop.
 *
 * Accessibility: the zone is a <label> for a visually hidden but focusable
 * native file input, so it works with the keyboard (Tab, then Enter or Space),
 * screen readers and touch without custom key handling. The whole zone is the
 * click target. Validation errors appear inline in a role="alert" region.
 *
 * Files are only read in the browser; nothing is uploaded.
 */
export function FileDropzone({
  kind,
  onFilesAccepted,
  onFilesRejected,
  multiple = false,
  maxFiles = 20,
  maxSizeBytes = MAX_FILE_SIZE_BYTES[kind],
  disabled = false,
  title,
  hint: hintOverride,
  maxFilesMessage,
  totalBytes,
  compact = false,
  showRejections = true,
  className,
}: FileDropzoneProps) {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const dragDepth = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const [rejections, setRejections] = useState<FileRejection[]>([]);

  const noun = kind === "pdf" ? "PDF" : "image";
  const heading =
    title ??
    (multiple ? `Choose ${noun} files` : `Choose ${noun === "PDF" ? "a PDF" : "an image"}`);
  const hint =
    hintOverride ??
    `${ACCEPTED_FORMAT_LABELS[kind]}, up to ${formatBytes(maxSizeBytes)}${
      multiple ? ` each, ${maxFiles} files max` : ""
    }`;

  function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;

    const incoming = Array.from(fileList);
    const accepted: File[] = [];
    const rejected: FileRejection[] = [];
    let usedBytes = totalBytes?.used ?? 0;

    if (!multiple && incoming.length > 1) {
      rejected.push({
        fileName: "",
        reason: "Please choose one file at a time.",
      });
      incoming.splice(1);
    }

    incoming.forEach((file, index) => {
      if (multiple && index >= maxFiles) {
        rejected.push({
          fileName: file.name,
          reason: maxFilesMessage ?? `Only ${maxFiles} files can be added at once.`,
        });
        return;
      }
      const result = validateFile(file, kind, maxSizeBytes);
      if (!result.ok) {
        rejected.push({ fileName: file.name, reason: result.error });
      } else if (totalBytes && usedBytes + file.size > totalBytes.max) {
        rejected.push({
          fileName: file.name,
          reason: `Adding it would go over the ${formatBytes(totalBytes.max)} limit for all files together.`,
        });
      } else {
        usedBytes += file.size;
        accepted.push(result.file);
      }
    });

    if (showRejections) setRejections(rejected);
    if (rejected.length > 0) onFilesRejected?.(rejected);
    if (accepted.length > 0) onFilesAccepted(accepted);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    handleFiles(event.target.files);
    // Reset so choosing the same file again still fires a change event.
    event.target.value = "";
  }

  function handleDragEnter(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    if (disabled) return;
    dragDepth.current += 1;
    setIsDragging(true);
  }

  function handleDragLeave(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setIsDragging(false);
  }

  function handleDragOver(event: DragEvent<HTMLLabelElement>) {
    // Required for the drop event to fire.
    event.preventDefault();
    event.dataTransfer.dropEffect = disabled ? "none" : "copy";
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    dragDepth.current = 0;
    setIsDragging(false);
    if (disabled) return;
    handleFiles(event.dataTransfer.files);
  }

  const describedBy = rejections.length > 0 ? `${hintId} ${errorId}` : hintId;

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <label
        htmlFor={inputId}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        data-dragging={isDragging || undefined}
        data-disabled={disabled || undefined}
        className={cn(
          "flex cursor-pointer items-center rounded-2xl border-2 border-dashed border-input bg-surface transition-colors",
          compact
            ? "flex-col gap-3 px-4 py-5 text-center sm:flex-row sm:gap-4 sm:text-left"
            : "min-h-64 flex-col justify-center gap-4 px-6 py-10 text-center",
          "hover:border-primary/50 hover:bg-primary-soft/40",
          "focus-within:border-primary focus-within:ring-3 focus-within:ring-ring/40",
          "data-dragging:border-primary data-dragging:bg-primary-soft",
          "data-disabled:cursor-not-allowed data-disabled:opacity-60 data-disabled:hover:border-input data-disabled:hover:bg-surface",
        )}
      >
        <input
          id={inputId}
          type="file"
          className="sr-only"
          accept={ACCEPT_ATTRIBUTE[kind]}
          multiple={multiple}
          disabled={disabled}
          onChange={handleChange}
          aria-describedby={describedBy}
        />
        <span
          className={cn(
            "inline-flex shrink-0 items-center justify-center rounded-full bg-background text-primary shadow-card ring-1 ring-border",
            compact ? "size-10" : "size-14",
          )}
        >
          <Upload className={compact ? "size-5" : "size-6"} aria-hidden="true" />
        </span>
        <span className={cn("flex flex-col gap-1", compact && "min-w-0 flex-1")}>
          <span className="text-base font-semibold text-foreground">
            {isDragging ? "Drop to add" : heading}
          </span>
          <span className="hidden text-sm text-muted-foreground sm:block">
            or drag and drop {multiple ? "files" : "a file"} here
          </span>
          {compact ? (
            <span id={hintId} className="text-xs text-muted-foreground">
              {hint}.
            </span>
          ) : null}
        </span>
        <span
          aria-hidden="true"
          className={cn(
            buttonVariants({ variant: compact ? "outline" : "default" }),
            "pointer-events-none",
          )}
        >
          Select {multiple ? "files" : "file"}
        </span>
        {compact ? null : (
          <span id={hintId} className="text-xs text-muted-foreground">
            {hint}. Processed on your device.
          </span>
        )}
      </label>

      {rejections.length > 0 ? (
        <FileRejectionsAlert
          id={errorId}
          rejections={rejections}
          onDismiss={() => setRejections([])}
        />
      ) : null}
    </div>
  );
}

/** Lists files that couldn't be added, each with its reason. */
export function FileRejectionsAlert({
  rejections,
  onDismiss,
  id,
}: {
  rejections: readonly FileRejection[];
  onDismiss?: () => void;
  id?: string;
}) {
  return (
    <Alert
      id={id}
      variant="error"
      title={
        rejections.length === 1
          ? "This file couldn't be added"
          : `${rejections.length} files couldn't be added`
      }
      onDismiss={onDismiss}
    >
      <ul className="flex flex-col gap-1">
        {rejections.map((rejection, index) => (
          <li key={`${rejection.fileName}-${index}`}>
            {rejection.fileName ? (
              <span className="font-medium text-foreground">{rejection.fileName}: </span>
            ) : null}
            {rejection.reason}
          </li>
        ))}
      </ul>
    </Alert>
  );
}
