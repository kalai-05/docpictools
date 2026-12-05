"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";

export type SortableControl = "earlier" | "later" | "remove";

interface UseSortableListOptions {
  items: readonly { id: string }[];
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
}

/**
 * Shared behaviour for lists the user puts in order (images, PDF files):
 *
 * - Buttons move an item earlier or later, or remove it. Focus then follows
 *   the moved item, so pressing the same button again keeps moving it; after a
 *   remove it goes to the neighbouring item. Mark each item element with
 *   `data-sortable-id` and each button with `data-control`.
 * - With a mouse, items can also be dragged into place (HTML drag and drop).
 *   Files dragged in from outside are ignored.
 */
export function useSortableList<T extends HTMLElement>({
  items,
  onMove,
  onRemove,
}: UseSortableListOptions) {
  const listRef = useRef<T>(null);
  const [focusTarget, setFocusTarget] = useState<{ id: string; control: SortableControl } | null>(
    null,
  );
  const [dragId, setDragId] = useState<string | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!focusTarget || !listRef.current) return;
    const item = listRef.current.querySelector<HTMLElement>(
      `[data-sortable-id="${focusTarget.id}"]`,
    );
    const preferred = item?.querySelector<HTMLButtonElement>(
      `[data-control="${focusTarget.control}"]`,
    );
    // At either end the button is disabled, so fall back to the opposite one.
    const fallback = item?.querySelector<HTMLButtonElement>(
      `[data-control="${focusTarget.control === "earlier" ? "later" : "earlier"}"]`,
    );
    (preferred && !preferred.disabled ? preferred : fallback)?.focus();
    setFocusTarget(null);
  }, [focusTarget, items]);

  function move(index: number, to: number, control: SortableControl) {
    const item = items[index];
    if (!item || to < 0 || to >= items.length) return;
    onMove(index, to);
    setFocusTarget({ id: item.id, control });
  }

  function remove(index: number) {
    const neighbour = items[index + 1] ?? items[index - 1];
    onRemove(index);
    if (neighbour) setFocusTarget({ id: neighbour.id, control: "remove" });
  }

  const dragIndex = dragId ? items.findIndex((item) => item.id === dragId) : -1;

  function endDrag() {
    setDragId(null);
    setOverIndex(null);
  }

  /** Props for each item element. */
  function itemProps(index: number, { label, draggable }: { label: string; draggable: boolean }) {
    const item = items[index]!;
    return {
      "data-sortable-id": item.id,
      draggable,
      onDragStart: (event: DragEvent<HTMLElement>) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", label);
        setDragId(item.id);
      },
      onDragOver: (event: DragEvent<HTMLElement>) => {
        if (dragIndex < 0) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        if (overIndex !== index) setOverIndex(index);
      },
      onDrop: (event: DragEvent<HTMLElement>) => {
        if (dragIndex < 0) return;
        event.preventDefault();
        if (dragIndex !== index) onMove(dragIndex, index);
        endDrag();
      },
      onDragEnd: endDrag,
    };
  }

  return {
    listRef,
    move,
    remove,
    itemProps,
    isDragged: (index: number) => items[index]?.id === dragId,
    isDropTarget: (index: number) => overIndex === index && dragIndex >= 0 && dragIndex !== index,
  };
}
