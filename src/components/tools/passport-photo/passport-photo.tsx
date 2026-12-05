"use client";

import { Crop, RefreshCw, RotateCcw, RotateCw, SlidersHorizontal, Undo2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { CropStage } from "@/components/tools/passport-photo/crop-stage";
import {
  loadPhoto,
  releasePhoto,
  rotatePhoto,
  type LoadedPhoto,
} from "@/components/tools/passport-photo/load-photo";
import { PhotoPreview } from "@/components/tools/passport-photo/photo-preview";
import {
  DEFAULT_PHOTO_SETTINGS,
  PhotoSettings,
  type PhotoSettingsValue,
} from "@/components/tools/passport-photo/photo-settings";
import { DownloadResult } from "@/components/tools/download-result";
import { FileDropzone } from "@/components/tools/file-dropzone";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useObjectUrls } from "@/hooks/use-object-urls";
import { deriveFileName } from "@/lib/files/download";
import { formatBytes } from "@/lib/files/validation";
import {
  cropWidthRange,
  initialCrop,
  reshapeCrop,
  zoomCrop,
  type CropRect,
} from "@/lib/image/crop-geometry";
import { renderCrop, type CropRenderOutcome } from "@/lib/image/crop-render";
import { describePhotoSize, resolvePhotoSize, type PhotoSize } from "@/lib/image/photo-size";
import { describeImageError, toProcessingError } from "@/lib/image/processing";
import { domKit } from "@/lib/image/resize-render";

type Step = "select" | "loading" | "edit" | "rendering" | "done";

interface Source {
  photo: LoadedPhoto;
  previewUrl: string;
  fileName: string;
}

interface Result {
  outcome: CropRenderOutcome;
  url: string;
  fileName: string;
  /** "35 × 45 mm" for print sizes, null for pixel sizes. */
  printSize: string | null;
  dpi: number | null;
}

const JPEG_QUALITY = 0.95;
/** Output pixels per photo pixel above which a softness warning shows. */
const UPSCALE_WARNING = 1.05;

function aspectOf(size: PhotoSize) {
  return size.widthPx / size.heightPx;
}

function sizeSuffix(settings: PhotoSettingsValue) {
  const clean = (text: string) => text.trim().replace(",", ".");
  return `${clean(settings.size.width)}x${clean(settings.size.height)}${settings.size.unit}`;
}

/**
 * The Passport Photo Resizer workspace: choose a photo → frame it → choose a
 * size → download. Everything runs in this browser tab with the Canvas API;
 * nothing is uploaded.
 */
export function PassportPhoto() {
  const objectUrls = useObjectUrls();
  const id = useId();
  const [step, setStep] = useState<Step>("select");
  const [source, setSource] = useState<Source | null>(null);
  const [settings, setSettings] = useState<PhotoSettingsValue>(DEFAULT_PHOTO_SETTINGS);
  /** Shape of the last valid size, which the crop frame keeps. */
  const [aspect, setAspect] = useState(() => {
    const check = resolvePhotoSize(DEFAULT_PHOTO_SETTINGS.size);
    return check.ok ? aspectOf(check.size) : 35 / 45;
  });
  const [crop, setCrop] = useState<CropRect | null>(null);
  const [showGuide, setShowGuide] = useState(true);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  /** The photo currently held, so it can be released on unmount. */
  const photoRef = useRef<LoadedPhoto | null>(null);
  /** Increments for each load, so a slow load can't overwrite a newer one. */
  const loadToken = useRef(0);

  useEffect(
    () => () => {
      loadToken.current += 1;
      if (photoRef.current) releasePhoto(photoRef.current);
      photoRef.current = null;
    },
    [],
  );

  function clearResult() {
    if (result) objectUrls.revoke(result.url);
    setResult(null);
  }

  function dropSource() {
    if (source) objectUrls.revoke(source.previewUrl);
    if (photoRef.current) releasePhoto(photoRef.current);
    photoRef.current = null;
    setSource(null);
    setCrop(null);
  }

  async function selectFile(file: File) {
    const token = ++loadToken.current;
    clearResult();
    dropSource();
    setError(null);
    setStep("loading");
    try {
      const photo = await loadPhoto(file);
      if (token !== loadToken.current) {
        releasePhoto(photo);
        return;
      }
      photoRef.current = photo;
      setSource({
        photo,
        previewUrl: objectUrls.create(photo.previewBlob),
        fileName: file.name,
      });
      setCrop(initialCrop(photo.width, photo.height, aspect));
      setStep("edit");
    } catch (caught) {
      if (token !== loadToken.current) return;
      setError(describeImageError(toProcessingError(caught), "used"));
      setStep("select");
    }
  }

  function changeSettings(next: PhotoSettingsValue) {
    setSettings(next);
    const check = resolvePhotoSize(next.size);
    if (!check.ok) return;
    const nextAspect = aspectOf(check.size);
    if (Math.abs(nextAspect - aspect) < 1e-9) return;
    setAspect(nextAspect);
    if (source && crop) {
      setCrop(reshapeCrop(crop, nextAspect, source.photo.width, source.photo.height));
    }
  }

  async function rotate(direction: "left" | "right") {
    if (!source || busy) return;
    setBusy(true);
    setError(null);
    try {
      const photo = await rotatePhoto(source.photo, direction);
      photoRef.current = photo;
      objectUrls.revoke(source.previewUrl);
      setSource({ ...source, photo, previewUrl: objectUrls.create(photo.previewBlob) });
      setCrop(initialCrop(photo.width, photo.height, aspect));
    } catch (caught) {
      // The old bitmaps may already be released, so start again.
      setError(describeImageError(toProcessingError(caught), "rotated"));
      photoRef.current = null;
      objectUrls.revoke(source.previewUrl);
      setSource(null);
      setCrop(null);
      setStep("select");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    loadToken.current += 1;
    clearResult();
    dropSource();
    setError(null);
    setBusy(false);
    setStep("select");
  }

  const check = resolvePhotoSize(settings.size);

  async function createPhoto() {
    if (!source || !crop || !check.ok) return;
    setError(null);
    setStep("rendering");
    try {
      const outcome = await renderCrop(
        source.photo.bitmap,
        source.photo.width,
        source.photo.height,
        {
          crop,
          width: check.size.widthPx,
          height: check.size.heightPx,
          background: settings.background,
          type: settings.format,
          quality: JPEG_QUALITY,
          dpi: check.size.dpi,
        },
        domKit,
      );
      setResult({
        outcome,
        url: objectUrls.create(outcome.blob),
        fileName: deriveFileName(
          source.fileName,
          sizeSuffix(settings),
          settings.format === "image/png" ? "png" : "jpg",
        ),
        printSize: settings.size.unit === "px" ? null : describePhotoSize(settings.size),
        dpi: check.size.dpi,
      });
      setStep("done");
    } catch (caught) {
      setError(describeImageError(toProcessingError(caught), "processed"));
      setStep("edit");
    }
  }

  if (step === "select" || step === "loading" || !source || !crop) {
    return (
      <div className="flex flex-col gap-4">
        {error ? (
          <Alert variant="error" title={error.title} onDismiss={() => setError(null)}>
            {error.message}
          </Alert>
        ) : null}
        <FileDropzone
          kind="image"
          onFilesAccepted={([file]) => file && void selectFile(file)}
          disabled={step === "loading"}
          title={step === "loading" ? "Opening your photo…" : "Choose a photo"}
        />
      </div>
    );
  }

  const { photo } = source;

  if (step === "done" && result) {
    return (
      <PhotoResult
        result={result}
        onAdjust={() => {
          clearResult();
          setStep("edit");
        }}
        onReset={reset}
      />
    );
  }

  const rendering = step === "rendering";
  const range = cropWidthRange(photo.width, photo.height, aspect);
  const upscale = check.ok ? check.size.widthPx / crop.width : 1;
  const sliderStep = Math.max((range.max - range.min) / 200, 0.01);
  const frameSizeId = `${id}-frame-size`;
  const helpId = `${id}-crop-help`;

  return (
    <div className="flex flex-col gap-6">
      {error ? (
        <Alert variant="error" title={error.title} onDismiss={() => setError(null)}>
          {error.message}
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section
          aria-labelledby={`${id}-crop-heading`}
          className="flex min-w-0 flex-col gap-4 rounded-2xl border bg-card p-4 shadow-card sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id={`${id}-crop-heading`} className="flex items-center gap-2 text-lg font-semibold">
              <Crop className="size-5 text-primary" aria-hidden="true" />
              Frame your photo
            </h2>
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="icon"
                onClick={() => void rotate("left")}
                disabled={busy || rendering}
                aria-label="Rotate left"
                title="Rotate left"
              >
                <RotateCcw aria-hidden="true" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => void rotate("right")}
                disabled={busy || rendering}
                aria-label="Rotate right"
                title="Rotate right"
              >
                <RotateCw aria-hidden="true" />
              </Button>
            </div>
          </div>
          <p id={helpId} className="-mt-2 text-sm text-muted-foreground">
            Drag the frame to move it and drag a corner to resize it. Keep the head centred, with
            some space above it.
          </p>

          <CropStage
            previewUrl={source.previewUrl}
            imageWidth={photo.width}
            imageHeight={photo.height}
            aspect={aspect}
            crop={crop}
            onChange={setCrop}
            background={settings.background}
            showGuide={showGuide}
            disabled={busy || rendering}
            describedBy={helpId}
          />

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={frameSizeId} className="text-sm font-medium text-foreground">
                Frame size
              </label>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCrop(initialCrop(photo.width, photo.height, aspect))}
                disabled={busy || rendering}
              >
                <Undo2 aria-hidden="true" />
                Reset frame
              </Button>
            </div>
            <input
              id={frameSizeId}
              type="range"
              min={range.min}
              max={range.max}
              step={sliderStep}
              value={Math.min(range.max, Math.max(range.min, crop.width))}
              onChange={(event) =>
                setCrop(
                  zoomCrop(crop, Number(event.target.value), photo.width, photo.height, aspect),
                )
              }
              disabled={busy || rendering}
              aria-valuetext={`${Math.round((crop.width / photo.width) * 100)} percent of the photo width`}
              className="mt-2 h-2 w-full cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={showGuide}
              onChange={(event) => setShowGuide(event.target.checked)}
              className="mt-0.5 size-4 accent-primary"
            />
            <span>
              <span className="block text-sm font-medium text-foreground">Show face guide</span>
              <span className="block text-xs text-muted-foreground">
                A rough oval to help centre the face. It isn&apos;t an official template and
                isn&apos;t saved in the photo.
              </span>
            </span>
          </label>

          {photo.downscaled ? (
            <p className="text-xs text-muted-foreground">
              Your photo was very large, so it was reduced to {photo.width} × {photo.height} px for
              editing. That&apos;s still far more detail than an ID photo needs.
            </p>
          ) : null}
        </section>

        <section
          aria-labelledby={`${id}-settings-heading`}
          className="flex min-w-0 flex-col rounded-2xl border bg-card p-4 shadow-card sm:p-5"
        >
          <h2
            id={`${id}-settings-heading`}
            className="flex items-center gap-2 text-lg font-semibold"
          >
            <SlidersHorizontal className="size-5 text-primary" aria-hidden="true" />
            Size and format
          </h2>

          <div className="mt-4 flex items-center gap-4 rounded-xl bg-surface p-3">
            <PhotoPreview
              preview={photo.preview}
              imageWidth={photo.width}
              imageHeight={photo.height}
              crop={crop}
              aspect={aspect}
              background={settings.background}
            />
            <p className="text-xs text-muted-foreground">
              Preview of your photo. The face guide isn&apos;t included.
            </p>
          </div>

          <div className="mt-5 flex-1">
            <PhotoSettings value={settings} onChange={changeSettings} disabled={rendering} />
          </div>

          {check.ok && upscale > UPSCALE_WARNING ? (
            <Alert variant="warning" title="Your photo will be enlarged" className="mt-5">
              The frame covers about {Math.round(crop.width)} × {Math.round(crop.height)} px of your
              photo, less than the {check.size.widthPx} × {check.size.heightPx} px output, so it may
              look soft. Make the frame larger, use a lower resolution, or use a sharper photo.
            </Alert>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              size="lg"
              onClick={() => void createPhoto()}
              disabled={!check.ok || busy || rendering}
              className="min-w-40 flex-1"
            >
              <Crop aria-hidden="true" />
              {rendering ? "Creating photo…" : "Create photo"}
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={reset}
              disabled={rendering}
              className="flex-1 sm:flex-none"
            >
              <RefreshCw aria-hidden="true" />
              Choose another
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}

function PhotoResult({
  result,
  onAdjust,
  onReset,
}: {
  result: Result;
  onAdjust: () => void;
  onReset: () => void;
}) {
  const { outcome } = result;
  const format = outcome.blob.type === "image/png" ? "PNG" : "JPEG";
  const sizeText = result.printSize
    ? `${result.printSize} at ${result.dpi} dpi`
    : `${outcome.width} × ${outcome.height} px`;
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 md:grid-cols-[auto_minmax(0,1fr)] md:items-start">
        <figure className="flex flex-col items-center rounded-2xl border bg-card p-5 shadow-card">
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob URL */}
          <img
            src={result.url}
            alt={`Your cropped photo, ${outcome.width} by ${outcome.height} pixels`}
            className="max-h-80 w-auto max-w-full rounded-md shadow-card ring-1 ring-border"
            style={{ aspectRatio: `${outcome.width} / ${outcome.height}` }}
          />
          <figcaption className="mt-3 text-center text-sm text-muted-foreground">
            <span className="block truncate font-medium text-foreground">{result.fileName}</span>
            <span>
              {outcome.width} × {outcome.height} px · {format} · {formatBytes(outcome.blob.size)}
            </span>
            {result.printSize ? (
              <span className="block">
                Prints at {result.printSize} ({result.dpi} dpi)
              </span>
            ) : null}
          </figcaption>
        </figure>
        <div className="flex min-w-0 flex-col gap-4">
          <DownloadResult
            title={`Your ${sizeText} photo is ready`}
            files={[{ blob: outcome.blob, fileName: result.fileName }]}
            onReset={onReset}
            resetLabel="Start with another photo"
          />
          <Button variant="outline" onClick={onAdjust} className="self-start">
            <SlidersHorizontal aria-hidden="true" />
            Adjust crop or size
          </Button>
          <p className="text-sm text-muted-foreground">
            Before you submit it, compare the photo with the official rules for your document. If an
            online form limits the file size, you can reduce it with the{" "}
            <Link href="/tools/image-compressor" className="font-medium text-primary underline">
              Image Compressor
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
