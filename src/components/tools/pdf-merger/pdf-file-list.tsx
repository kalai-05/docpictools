"use client";

import { ChevronDown, ChevronUp, FileText, GripVertical, LoaderCircle, Trash2 } from "lucide-react";

import { useSortableList } from "@/components/tools/sortable/use-sortable-list";
import { formatBytes } from "@/lib/files/validation";
import { type PdfInspection } from "@/lib/pdf/merge-pdfs";
import { describePageSize } from "@/lib/pdf/paper-size";
import { cn } from "@/lib/utils";

export interface ListPdf {
  id: string;
  file: File;
  status: "loading" | "ready";
  info?: PdfInspection;
}

interface PdfFileListProps {
  files: readonly ListPdf[];
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  disabled?: boolean;
}

const iconButton =
  "inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-35";

function describe(info: PdfInspection): string {
  const pages = `${info.pageCount} page${info.pageCount === 1 ? "" : "s"}`;
  return `${pages} · ${info.mixedSizes ? "mixed page sizes" : describePageSize(info.firstPage)}`;
}

/**
 * The PDFs in merge order. Each row has buttons to move it up or down and to
 * remove it (keyboard, screen reader and touch friendly); with a mouse, rows
 * can also be dragged into place.
 */
export function PdfFileList({ files, onMove, onRemove, disabled = false }: PdfFileListProps) {
  const { listRef, move, remove, itemProps, isDragged, isDropTarget } =
    useSortableList<HTMLOListElement>({ items: files, onMove, onRemove });

  return (
    <ol ref={listRef} aria-label="PDF files in merge order" className="flex flex-col gap-2">
      {files.map((item, index) => {
        const position = index + 1;
        const name = item.file.name;
        const ready = item.status === "ready";
        return (
          <li
            key={item.id}
            {...itemProps(index, { label: name, draggable: !disabled && ready })}
            className={cn(
              "group flex items-center gap-2 rounded-xl border bg-card py-2 pr-1.5 pl-2 shadow-card transition-[box-shadow,opacity,border-color] sm:gap-3 sm:pl-3",
              isDragged(index) && "opacity-50",
              isDropTarget(index) && "border-primary ring-3 ring-ring/40",
            )}
          >
            <GripVertical
              className={cn(
                "hidden size-4 shrink-0 text-muted-foreground/60 sm:block",
                !disabled && ready && "cursor-grab group-hover:text-muted-foreground",
              )}
              aria-hidden="true"
            />
            <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-foreground/85 text-xs font-semibold text-background tabular-nums">
              <span className="sr-only">File </span>
              {position}
            </span>
            <span className="hidden size-10 shrink-0 items-center justify-center rounded-lg bg-destructive-soft text-destructive sm:inline-flex">
              {ready ? (
                <FileText className="size-5" aria-hidden="true" />
              ) : (
                <LoaderCircle
                  className="size-5 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground" title={name}>
                {name}
              </p>
              <p className="text-xs text-muted-foreground" data-file-details>
                {formatBytes(item.file.size)} ·{" "}
                {ready && item.info ? describe(item.info) : "Checking file…"}
              </p>
            </div>
            <div className="flex shrink-0 items-center">
              <button
                type="button"
                data-control="earlier"
                className={iconButton}
                disabled={disabled || index === 0}
                onClick={() => move(index, index - 1, "earlier")}
                aria-label={`Move ${name} up (now file ${position})`}
              >
                <ChevronUp className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-control="later"
                className={iconButton}
                disabled={disabled || index === files.length - 1}
                onClick={() => move(index, index + 1, "later")}
                aria-label={`Move ${name} down (now file ${position})`}
              >
                <ChevronDown className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-control="remove"
                className={cn(iconButton, "hover:bg-destructive-soft hover:text-destructive")}
                disabled={disabled}
                onClick={() => remove(index)}
                aria-label={`Remove ${name}`}
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
