"use client";

import { ChevronLeft, ChevronRight, GripVertical, LoaderCircle, Trash2 } from "lucide-react";

import { useSortableList } from "@/components/tools/sortable/use-sortable-list";
import { formatBytes } from "@/lib/files/validation";
import { cn } from "@/lib/utils";

export interface ListImage {
  id: string;
  file: File;
  status: "loading" | "ready";
  thumbnailUrl?: string;
  width?: number;
  height?: number;
}

interface ImageListProps {
  images: readonly ListImage[];
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  disabled?: boolean;
}

const iconButton =
  "inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-35";

/**
 * The images in page order. Each card has buttons to move it earlier or later
 * and to remove it, which work with the keyboard, screen readers and touch.
 * With a mouse, cards can also be dragged into place.
 *
 * After a move, focus follows the moved image, so pressing the same button
 * again keeps moving it.
 */
export function ImageList({ images, onMove, onRemove, disabled = false }: ImageListProps) {
  const { listRef, move, remove, itemProps, isDragged, isDropTarget } =
    useSortableList<HTMLOListElement>({ items: images, onMove, onRemove });

  return (
    <ol
      ref={listRef}
      aria-label="Images in page order"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4"
    >
      {images.map((image, index) => {
        const page = index + 1;
        const name = image.file.name;
        const dragged = isDragged(index);
        const target = isDropTarget(index);
        return (
          <li
            key={image.id}
            {...itemProps(index, {
              label: name,
              draggable: !disabled && image.status === "ready",
            })}
            className={cn(
              "group flex flex-col overflow-hidden rounded-xl border bg-card shadow-card transition-[box-shadow,opacity,border-color]",
              dragged && "opacity-50",
              target && "border-primary ring-3 ring-ring/40",
            )}
          >
            <div className="relative aspect-[4/5] bg-[conic-gradient(var(--color-muted)_25%,transparent_0_50%,var(--color-muted)_0_75%,transparent_0)] bg-[length:16px_16px]">
              {image.status === "ready" && image.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- local blob URL thumbnail
                <img
                  src={image.thumbnailUrl}
                  alt=""
                  draggable={false}
                  className="absolute inset-0 size-full object-contain p-2"
                />
              ) : (
                <span className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                  <LoaderCircle
                    className="size-6 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                  <span className="sr-only">Reading {name}</span>
                </span>
              )}
              <span className="absolute top-2 left-2 rounded-md bg-foreground/85 px-2 py-0.5 text-xs font-semibold text-background tabular-nums">
                <span className="sr-only">Page </span>
                {page}
              </span>
              {!disabled && image.status === "ready" ? (
                <GripVertical
                  className="absolute top-2 right-2 hidden size-5 cursor-grab rounded bg-background/80 text-muted-foreground group-hover:block"
                  aria-hidden="true"
                />
              ) : null}
            </div>
            <div className="flex min-w-0 flex-col gap-0.5 border-t px-3 pt-2">
              <p className="truncate text-sm font-medium text-foreground" title={name}>
                {name}
              </p>
              <p className="text-xs text-muted-foreground">{formatBytes(image.file.size)}</p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {image.width && image.height ? `${image.width} × ${image.height} px` : "Reading…"}
              </p>
            </div>
            <div className="flex items-center justify-between px-1.5 pt-1 pb-1.5">
              <div className="flex">
                <button
                  type="button"
                  data-control="earlier"
                  className={iconButton}
                  disabled={disabled || index === 0}
                  onClick={() => move(index, index - 1, "earlier")}
                  aria-label={`Move ${name} earlier (now page ${page})`}
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-control="later"
                  className={iconButton}
                  disabled={disabled || index === images.length - 1}
                  onClick={() => move(index, index + 1, "later")}
                  aria-label={`Move ${name} later (now page ${page})`}
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              </div>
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
