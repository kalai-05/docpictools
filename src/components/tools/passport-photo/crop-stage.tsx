"use client";

import { useRef, type KeyboardEvent, type PointerEvent } from "react";

import {
  CROP_MARGIN,
  moveCrop,
  resizeFromCorner,
  zoomCrop,
  type Corner,
  type CropRect,
} from "@/lib/image/crop-geometry";
import { cn } from "@/lib/utils";

interface CropStageProps {
  previewUrl: string;
  /** Size of the working photo; the crop is in these pixels. */
  imageWidth: number;
  imageHeight: number;
  aspect: number;
  crop: CropRect;
  onChange: (crop: CropRect) => void;
  /** Shown where the frame goes past the photo. */
  background: string;
  showGuide: boolean;
  disabled?: boolean;
  describedBy?: string;
}

const corners: readonly Corner[] = ["nw", "ne", "sw", "se"];

const cornerPosition: Record<Corner, string> = {
  nw: "-top-3 -left-3 cursor-nwse-resize",
  ne: "-top-3 -right-3 cursor-nesw-resize",
  sw: "-bottom-3 -left-3 cursor-nesw-resize",
  se: "-bottom-3 -right-3 cursor-nwse-resize",
};

/**
 * The photo with a crop frame of a fixed shape. Drag inside the frame to move
 * it and drag a corner to resize it, with a mouse, pen or finger (pointer
 * events, with touch scrolling turned off on the frame). With the keyboard,
 * focus the frame and use the arrow keys to move it and + or − to resize it.
 *
 * The stage shows the photo with a margin around it, where the frame may go
 * for tightly framed photos; that area shows the background colour.
 */
export function CropStage({
  previewUrl,
  imageWidth,
  imageHeight,
  aspect,
  crop,
  onChange,
  background,
  showGuide,
  disabled = false,
  describedBy,
}: CropStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    mode: "move" | Corner;
    pointerId: number;
    startX: number;
    startY: number;
    start: CropRect;
    /** Screen pixels per photo pixel. */
    scale: number;
  } | null>(null);

  const span = 1 + 2 * CROP_MARGIN;
  const left = (x: number) => `${((x + CROP_MARGIN * imageWidth) / (span * imageWidth)) * 100}%`;
  const top = (y: number) => `${((y + CROP_MARGIN * imageHeight) / (span * imageHeight)) * 100}%`;
  const width = (w: number) => `${(w / (span * imageWidth)) * 100}%`;
  const height = (h: number) => `${(h / (span * imageHeight)) * 100}%`;

  function startDrag(event: PointerEvent<HTMLElement>, mode: "move" | Corner) {
    if (disabled || !stageRef.current || (event.pointerType === "mouse" && event.button !== 0))
      return;
    event.preventDefault();
    event.stopPropagation();
    const rect = stageRef.current.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      mode,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      start: crop,
      scale: rect.width / (span * imageWidth),
    };
  }

  function moveDrag(event: PointerEvent<HTMLElement>) {
    const state = drag.current;
    if (!state || state.pointerId !== event.pointerId) return;
    const dx = (event.clientX - state.startX) / state.scale;
    const dy = (event.clientY - state.startY) / state.scale;
    onChange(
      state.mode === "move"
        ? moveCrop(state.start, dx, dy, imageWidth, imageHeight, aspect)
        : resizeFromCorner(state.start, state.mode, dx, dy, imageWidth, imageHeight, aspect),
    );
  }

  function endDrag(event: PointerEvent<HTMLElement>) {
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return;
    const step = (event.shiftKey ? 0.1 : 0.01) * imageWidth;
    let next: CropRect | null = null;
    if (event.key === "ArrowLeft") next = moveCrop(crop, -step, 0, imageWidth, imageHeight, aspect);
    if (event.key === "ArrowRight") next = moveCrop(crop, step, 0, imageWidth, imageHeight, aspect);
    if (event.key === "ArrowUp") next = moveCrop(crop, 0, -step, imageWidth, imageHeight, aspect);
    if (event.key === "ArrowDown") next = moveCrop(crop, 0, step, imageWidth, imageHeight, aspect);
    // "+" zooms in on the photo, so the frame gets smaller.
    if (event.key === "+" || event.key === "=")
      next = zoomCrop(crop, crop.width * 0.95, imageWidth, imageHeight, aspect);
    if (event.key === "-" || event.key === "_")
      next = zoomCrop(crop, crop.width / 0.95, imageWidth, imageHeight, aspect);
    if (next) {
      event.preventDefault();
      onChange(next);
    }
  }

  const inset = `${(CROP_MARGIN / span) * 100}%`;
  const imageSize = `${(1 / span) * 100}%`;

  return (
    <div
      className="mx-auto w-full"
      style={{ maxWidth: `min(100%, calc(65vh * ${imageWidth / imageHeight}))` }}
    >
      <div
        ref={stageRef}
        className="relative w-full overflow-hidden rounded-xl ring-1 ring-border select-none"
        style={{ aspectRatio: `${imageWidth} / ${imageHeight}`, backgroundColor: background }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- local blob URL preview */}
        <img
          src={previewUrl}
          alt="Your photo"
          draggable={false}
          className="pointer-events-none absolute max-w-none"
          style={{ left: inset, top: inset, width: imageSize, height: imageSize }}
        />
        <div
          role="group"
          tabIndex={disabled ? -1 : 0}
          aria-label="Crop frame. Use the arrow keys to move it (hold Shift for bigger steps), and plus or minus to make it smaller or larger."
          aria-describedby={describedBy}
          aria-disabled={disabled || undefined}
          onKeyDown={handleKey}
          onPointerDown={(event) => startDrag(event, "move")}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          data-crop-frame
          className={cn(
            "absolute touch-none outline-none",
            "shadow-[0_0_0_9999px_rgb(15_23_42/0.55)] ring-2 ring-white",
            "focus-visible:ring-4 focus-visible:ring-primary",
            disabled ? "cursor-default" : "cursor-move",
          )}
          style={{
            left: left(crop.x),
            top: top(crop.y),
            width: width(crop.width),
            height: height(crop.height),
          }}
        >
          {showGuide ? (
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 size-full"
              aria-hidden="true"
            >
              <ellipse
                cx="50"
                cy="44"
                rx="27"
                ry="31"
                fill="none"
                stroke="white"
                strokeWidth="0.8"
                strokeDasharray="3 2"
                vectorEffect="non-scaling-stroke"
                style={{ strokeWidth: 1.5 }}
              />
              <line
                x1="50"
                y1="0"
                x2="50"
                y2="100"
                stroke="white"
                strokeOpacity="0.5"
                vectorEffect="non-scaling-stroke"
                style={{ strokeWidth: 1 }}
              />
            </svg>
          ) : null}
          {disabled
            ? null
            : corners.map((corner) => (
                <span
                  key={corner}
                  aria-hidden="true"
                  data-corner={corner}
                  onPointerDown={(event) => startDrag(event, corner)}
                  onPointerMove={moveDrag}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  className={cn(
                    "absolute flex size-6 touch-none items-center justify-center",
                    cornerPosition[corner],
                  )}
                >
                  <span className="size-3.5 rounded-full border-2 border-primary bg-white shadow" />
                </span>
              ))}
        </div>
      </div>
    </div>
  );
}
