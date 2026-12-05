"use client";

import { useEffect, useRef } from "react";

import { visiblePart, type CropRect } from "@/lib/image/crop-geometry";

interface PhotoPreviewProps {
  /** Small copy of the photo. */
  preview: ImageBitmap;
  /** Size of the working photo the crop refers to. */
  imageWidth: number;
  imageHeight: number;
  crop: CropRect;
  aspect: number;
  background: string;
}

const PREVIEW_WIDTH = 150;

/** A live, small preview of the cropped photo, redrawn at most once per frame. */
export function PhotoPreview({
  preview,
  imageWidth,
  imageHeight,
  crop,
  aspect,
  background,
}: PhotoPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const height = Math.round(PREVIEW_WIDTH / aspect);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(PREVIEW_WIDTH * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.imageSmoothingQuality = "high";
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const part = visiblePart(crop, imageWidth, imageHeight);
      if (!part) return;
      const toPreview = preview.width / imageWidth;
      const scale = canvas.width / crop.width;
      ctx.drawImage(
        preview,
        part.x * toPreview,
        part.y * toPreview,
        part.width * toPreview,
        part.height * toPreview,
        (part.x - crop.x) * scale,
        (part.y - crop.y) * scale,
        part.width * scale,
        part.height * scale,
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [preview, imageWidth, imageHeight, crop, height, background]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Preview of the cropped photo"
      className="rounded-md shadow-card ring-1 ring-border"
      style={{ width: PREVIEW_WIDTH, height }}
    />
  );
}
