"use client";

import { Link2, Link2Off, RefreshCw, Scaling, SlidersHorizontal } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { findPreset, presetGroups } from "@/components/tools/image-resizer/presets";
import {
  formatExtensions,
  formatLabels,
  inferImageType,
  resolveOutputType,
  type OutputChoice,
} from "@/components/tools/image-shared/formats";
import { ImageFigure } from "@/components/tools/image-shared/image-figure";
import { DownloadResult } from "@/components/tools/download-result";
import { FileDropzone } from "@/components/tools/file-dropzone";
import { ProcessingProgress } from "@/components/tools/processing-progress";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useObjectUrls } from "@/hooks/use-object-urls";
import { type OutputMimeType } from "@/lib/image/compress-core";
import { deriveFileName } from "@/lib/files/download";
import { formatBytes } from "@/lib/files/validation";
import { canEncode, describeImageError, ImageProcessingError } from "@/lib/image/processing";
import {
  aspectDiffers,
  formatMegapixels,
  heightForWidth,
  validateDimensions,
  widthForHeight,
  type FitMode,
  type ResizeOutcome,
} from "@/lib/image/resize-core";
import { resizeImage } from "@/lib/image/resize-image";
import { MAX_SOURCE_PIXELS } from "@/lib/image/worker-protocol";
import { cn } from "@/lib/utils";

interface SourceImage {
  file: File;
  type: OutputMimeType;
  url: string;
  width: number | null;
  height: number | null;
}

interface ResizedImage {
  outcome: ResizeOutcome;
  url: string;
  fileName: string;
}

interface Settings {
  widthText: string;
  heightText: string;
  keepAspect: boolean;
  fit: FitMode;
  presetId: string;
  output: OutputChoice;
  qualityPercent: number;
  /** For PNG/WebP: keep empty and transparent areas transparent. */
  transparent: boolean;
  background: string;
}

const DEFAULT_SETTINGS: Settings = {
  widthText: "",
  heightText: "",
  keepAspect: true,
  fit: "cover",
  presetId: "custom",
  output: "original",
  qualityPercent: 90,
  transparent: true,
  background: "#ffffff",
};

type Step = "select" | "settings" | "processing" | "done";

const fieldLabel = "text-sm font-medium text-foreground";
const hint = "mt-1.5 text-xs text-muted-foreground";
const control =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none transition-[border-color,box-shadow] focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20";

const fitOptions: readonly { value: FitMode; title: string; text: string }[] = [
  { value: "cover", title: "Crop to fill", text: "Fills the size, trims the edges" },
  { value: "contain", title: "Fit inside", text: "Shows everything, adds a border" },
  { value: "stretch", title: "Stretch", text: "Fills the size, may distort" },
];

/**
 * The Image Resizer workspace: choose → set size → resize → download.
 * Everything runs in this browser tab with the Canvas API; nothing is uploaded.
 */
export function ImageResizer() {
  const objectUrls = useObjectUrls();
  const [step, setStep] = useState<Step>("select");
  const [source, setSource] = useState<SourceImage | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<ResizedImage | null>(null);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const [webpSupported, setWebpSupported] = useState(true);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time browser capability check
    setWebpSupported(canEncode("image/webp"));
  }, []);
  useEffect(() => () => abortRef.current?.abort(), []);

  function clearResult() {
    if (result) objectUrls.revoke(result.url);
    setResult(null);
  }

  function selectFile(file: File) {
    const type = inferImageType(file);
    if (!type) return;
    clearResult();
    if (source) objectUrls.revoke(source.url);
    setError(null);
    setSource({ file, type, url: objectUrls.create(file), width: null, height: null });
    // Keep format and quality preferences, reset the size for the new image.
    setSettings((current) => ({
      ...current,
      widthText: "",
      heightText: "",
      keepAspect: true,
      presetId: "custom",
    }));
    setStep("settings");
  }

  function handleImageLoaded(image: HTMLImageElement, url: string) {
    const { naturalWidth: width, naturalHeight: height } = image;
    setSource((current) =>
      current && current.url === url && current.width === null
        ? { ...current, width, height }
        : current,
    );
    // Start from the original size the first time the image loads.
    setSettings((current) =>
      current.widthText === "" && current.heightText === ""
        ? { ...current, widthText: String(width), heightText: String(height) }
        : current,
    );
  }

  function reset() {
    abortRef.current?.abort();
    clearResult();
    if (source) objectUrls.revoke(source.url);
    setSource(null);
    setError(null);
    setProgress(0);
    setStep("select");
  }

  const sourceWidth = source?.width ?? null;
  const sourceHeight = source?.height ?? null;
  const ready = sourceWidth !== null && sourceHeight !== null;
  const check = validateDimensions(settings.widthText, settings.heightText);
  const outputType = source ? resolveOutputType(settings.output, source.type) : "image/jpeg";
  const tooManySourcePixels = ready && sourceWidth * sourceHeight > MAX_SOURCE_PIXELS;

  async function startResize() {
    if (!source || !check.ok || !ready) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setError(null);
    setProgress(0);
    setStep("processing");

    const shapeChanges = aspectDiffers(sourceWidth, sourceHeight, check.width, check.height);
    const fit: FitMode = settings.keepAspect || !shapeChanges ? "stretch" : settings.fit;
    const keepAlpha = outputType !== "image/jpeg" && settings.transparent;

    try {
      const outcome = await resizeImage(
        source.file,
        {
          width: check.width,
          height: check.height,
          fit,
          outputType,
          quality: settings.qualityPercent / 100,
          background: keepAlpha ? null : settings.background,
        },
        { onProgress: (f) => setProgress(Math.round(f * 100)), signal: controller.signal },
      );
      if (controller.signal.aborted) return;
      setResult({
        outcome,
        url: objectUrls.create(outcome.blob),
        fileName: deriveFileName(
          source.file.name,
          `${outcome.width}x${outcome.height}`,
          formatExtensions[outputType],
        ),
      });
      setStep("done");
    } catch (caught) {
      if (caught instanceof ImageProcessingError && caught.code === "aborted") return;
      setError(describeImageError(caught, "resized"));
      setStep("settings");
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  }

  if (step === "select" || !source) {
    return (
      <FileDropzone
        kind="image"
        onFilesAccepted={([file]) => file && selectFile(file)}
        title="Choose an image to resize"
      />
    );
  }

  const originalDims = ready ? `${sourceWidth} × ${sourceHeight} px` : "Reading size…";
  const originalFigure = (
    <ImageFigure
      src={source.url}
      label="Original"
      alt={`Original image: ${source.file.name}`}
      onLoad={(image) => handleImageLoaded(image, source.url)}
      details={
        <>
          <span className="block truncate font-medium text-foreground">{source.file.name}</span>
          <span>
            {formatBytes(source.file.size)} · {formatLabels[source.type]} · {originalDims}
          </span>
        </>
      }
    />
  );

  if (step === "done" && result) {
    return (
      <ResizeResult
        originalFigure={originalFigure}
        source={source}
        result={result}
        onAdjust={() => {
          clearResult();
          setStep("settings");
        }}
        onReset={reset}
      />
    );
  }

  const canResize =
    ready && check.ok && !tooManySourcePixels && !(outputType === "image/webp" && !webpSupported);

  return (
    <div className="flex flex-col gap-6">
      {error ? (
        <Alert variant="error" title={error.title} onDismiss={() => setError(null)}>
          {error.message}
        </Alert>
      ) : null}
      {tooManySourcePixels ? (
        <Alert variant="error" title="This image has too many pixels">
          It is {originalDims}. Images up to {MAX_SOURCE_PIXELS / 1_000_000} megapixels can be
          resized safely in the browser. Please use a smaller image.
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        {originalFigure}
        <section
          aria-labelledby="resizer-settings-heading"
          className="flex flex-col rounded-2xl border bg-card p-5 shadow-card sm:p-6"
        >
          <h2
            id="resizer-settings-heading"
            className="flex items-center gap-2 text-lg font-semibold"
          >
            <SlidersHorizontal className="size-5 text-primary" aria-hidden="true" />
            New size
          </h2>
          <div className="mt-5 flex-1">
            {ready ? (
              <ResizeSettingsForm
                settings={settings}
                onChange={setSettings}
                sourceWidth={sourceWidth}
                sourceHeight={sourceHeight}
                inputType={source.type}
                outputType={outputType}
                webpSupported={webpSupported}
                disabled={step === "processing"}
              />
            ) : (
              <p className="text-sm text-muted-foreground">Reading image size…</p>
            )}
          </div>
          {step === "processing" ? null : (
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" onClick={startResize} disabled={!canResize} className="sm:flex-1">
                <Scaling aria-hidden="true" />
                Resize image
              </Button>
              <Button size="lg" variant="outline" onClick={reset}>
                <RefreshCw aria-hidden="true" />
                Choose another
              </Button>
            </div>
          )}
        </section>
      </div>

      {step === "processing" ? (
        <ProcessingProgress
          label="Resizing image"
          detail={`${source.file.name} · processed on your device`}
          value={progress}
          onCancel={() => {
            abortRef.current?.abort();
            setStep("settings");
          }}
        />
      ) : null}
    </div>
  );
}

interface ResizeSettingsFormProps {
  settings: Settings;
  onChange: (update: (current: Settings) => Settings) => void;
  sourceWidth: number;
  sourceHeight: number;
  inputType: OutputMimeType;
  outputType: OutputMimeType;
  webpSupported: boolean;
  disabled: boolean;
}

function ResizeSettingsForm({
  settings,
  onChange,
  sourceWidth,
  sourceHeight,
  inputType,
  outputType,
  webpSupported,
  disabled,
}: ResizeSettingsFormProps) {
  const id = useId();
  const ids = {
    preset: `${id}-preset`,
    width: `${id}-width`,
    height: `${id}-height`,
    widthError: `${id}-width-error`,
    heightError: `${id}-height-error`,
    total: `${id}-total`,
    aspect: `${id}-aspect`,
    output: `${id}-output`,
    quality: `${id}-quality`,
    background: `${id}-background`,
    transparent: `${id}-transparent`,
    summary: `${id}-summary`,
  };
  const set = (patch: Partial<Settings>) => onChange((current) => ({ ...current, ...patch }));
  const check = validateDimensions(settings.widthText, settings.heightText);
  const errors = check.ok ? {} : check.errors;
  const width = check.ok ? check.width : null;
  const height = check.ok ? check.height : null;
  const shapeChanges =
    width !== null && height !== null && aspectDiffers(sourceWidth, sourceHeight, width, height);
  const showFit = !settings.keepAspect && shapeChanges;
  const addsBorder = showFit && settings.fit === "contain";
  const lossy = outputType !== "image/png";
  const canBeTransparent = outputType !== "image/jpeg";
  const showBackground = !canBeTransparent || !settings.transparent;
  const enlarging =
    width !== null && height !== null && (width > sourceWidth || height > sourceHeight);

  function changeWidth(text: string) {
    const value = /^\d+$/.test(text.trim()) ? Number(text) : null;
    set({
      widthText: text,
      presetId: "custom",
      ...(settings.keepAspect && value && value > 0
        ? { heightText: String(heightForWidth(value, sourceWidth, sourceHeight)) }
        : {}),
    });
  }

  function changeHeight(text: string) {
    const value = /^\d+$/.test(text.trim()) ? Number(text) : null;
    set({
      heightText: text,
      presetId: "custom",
      ...(settings.keepAspect && value && value > 0
        ? { widthText: String(widthForHeight(value, sourceWidth, sourceHeight)) }
        : {}),
    });
  }

  function toggleAspect(keep: boolean) {
    const value = Number(settings.widthText);
    set({
      keepAspect: keep,
      ...(keep && Number.isInteger(value) && value > 0
        ? { heightText: String(heightForWidth(value, sourceWidth, sourceHeight)) }
        : {}),
    });
  }

  function choosePreset(presetId: string) {
    const preset = findPreset(presetId);
    if (!preset) {
      set({ presetId: "custom" });
      return;
    }
    if (preset.kind === "scale") {
      const w = Math.max(1, Math.round(sourceWidth * preset.scale));
      set({
        presetId,
        keepAspect: true,
        widthText: String(w),
        heightText: String(heightForWidth(w, sourceWidth, sourceHeight)),
      });
    } else if (preset.kind === "width") {
      set({
        presetId,
        keepAspect: true,
        widthText: String(preset.width),
        heightText: String(heightForWidth(preset.width, sourceWidth, sourceHeight)),
      });
    } else {
      set({
        presetId,
        keepAspect: false,
        fit: "cover",
        widthText: String(preset.width),
        heightText: String(preset.height),
      });
    }
  }

  const describedBy = (field: "width" | "height") =>
    [
      errors[field] ? (field === "width" ? ids.widthError : ids.heightError) : null,
      errors.total ? ids.total : null,
      ids.summary,
    ]
      .filter(Boolean)
      .join(" ");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <label htmlFor={ids.preset} className={fieldLabel}>
          Preset
        </label>
        <select
          id={ids.preset}
          value={settings.presetId}
          onChange={(event) => choosePreset(event.target.value)}
          disabled={disabled}
          className={cn(control, "mt-2")}
        >
          <option value="custom">Custom size</option>
          {presetGroups.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.presets.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      <fieldset disabled={disabled}>
        <legend className={fieldLabel}>Dimensions in pixels</legend>
        <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-start gap-2">
          <div>
            <label htmlFor={ids.width} className="text-xs text-muted-foreground">
              Width
            </label>
            <NumberField
              id={ids.width}
              value={settings.widthText}
              onChange={changeWidth}
              invalid={Boolean(errors.width || errors.total)}
              describedBy={describedBy("width")}
            />
          </div>
          <span
            className="mt-7 inline-flex size-10 items-center justify-center text-muted-foreground"
            aria-hidden="true"
          >
            {settings.keepAspect ? <Link2 className="size-4" /> : <Link2Off className="size-4" />}
          </span>
          <div>
            <label htmlFor={ids.height} className="text-xs text-muted-foreground">
              Height
            </label>
            <NumberField
              id={ids.height}
              value={settings.heightText}
              onChange={changeHeight}
              invalid={Boolean(errors.height || errors.total)}
              describedBy={describedBy("height")}
            />
          </div>
        </div>
        {errors.width ? (
          <p id={ids.widthError} className="mt-1.5 text-xs font-medium text-destructive">
            {errors.width}
          </p>
        ) : null}
        {errors.height ? (
          <p id={ids.heightError} className="mt-1.5 text-xs font-medium text-destructive">
            {errors.height}
          </p>
        ) : null}
        {errors.total ? (
          <p id={ids.total} className="mt-1.5 text-xs font-medium text-destructive">
            {errors.total}
          </p>
        ) : null}

        <label htmlFor={ids.aspect} className="mt-4 flex cursor-pointer items-start gap-3">
          <input
            id={ids.aspect}
            type="checkbox"
            checked={settings.keepAspect}
            onChange={(event) => toggleAspect(event.target.checked)}
            className="mt-0.5 size-4 accent-primary"
          />
          <span>
            <span className="block text-sm font-medium text-foreground">Maintain aspect ratio</span>
            <span className="block text-xs text-muted-foreground">
              Changing one side updates the other, so the image isn&apos;t distorted.
            </span>
          </span>
        </label>
      </fieldset>

      {showFit ? (
        <fieldset disabled={disabled}>
          <legend className={fieldLabel}>The new shape is different. How should it fit?</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {fitOptions.map((option) => (
              <label
                key={option.value}
                className="flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-colors has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:ring-3 has-focus-visible:ring-ring/40"
              >
                <input
                  type="radio"
                  name={`${id}-fit`}
                  value={option.value}
                  checked={settings.fit === option.value}
                  onChange={() => set({ fit: option.value })}
                  className="mt-0.5 size-4 accent-primary"
                />
                <span>
                  <span className="block text-sm font-medium text-foreground">{option.title}</span>
                  <span className="block text-xs text-muted-foreground">{option.text}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <p
        id={ids.summary}
        className="rounded-lg bg-surface px-3 py-2 text-sm text-muted-foreground"
        aria-live="polite"
      >
        {width !== null && height !== null ? (
          <>
            New size:{" "}
            <span className="font-medium text-foreground">
              {width} × {height} px
            </span>{" "}
            ({formatMegapixels(width * height)}), from {sourceWidth} × {sourceHeight} px.
          </>
        ) : (
          "Enter a valid width and height."
        )}
      </p>
      {enlarging ? (
        <Alert variant="warning" title="This makes the image larger">
          Enlarging can&apos;t add detail, so the result may look soft or blurry.
        </Alert>
      ) : null}

      <div>
        <label htmlFor={ids.output} className={fieldLabel}>
          Output format
        </label>
        <select
          id={ids.output}
          value={settings.output}
          onChange={(event) => set({ output: event.target.value as OutputChoice })}
          disabled={disabled}
          className={cn(control, "mt-2")}
        >
          <option value="original">Same as original ({formatLabels[inputType]})</option>
          <option value="image/jpeg">JPEG</option>
          <option value="image/png">PNG</option>
          <option value="image/webp" disabled={!webpSupported}>
            WebP{webpSupported ? "" : " (not supported by this browser)"}
          </option>
        </select>
        {outputType === "image/webp" && !webpSupported ? (
          <p className="mt-1.5 text-xs font-medium text-destructive">
            This browser can&apos;t save WebP images. Choose JPEG or PNG.
          </p>
        ) : null}
      </div>

      {lossy ? (
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor={ids.quality} className={fieldLabel}>
              {formatLabels[outputType]} quality
            </label>
            <output
              htmlFor={ids.quality}
              className="text-sm font-semibold text-primary tabular-nums"
            >
              {settings.qualityPercent}%
            </output>
          </div>
          <input
            id={ids.quality}
            type="range"
            min={10}
            max={100}
            step={1}
            value={settings.qualityPercent}
            onChange={(event) => set({ qualityPercent: Number(event.target.value) })}
            disabled={disabled}
            aria-valuetext={`${settings.qualityPercent} percent`}
            className="mt-3 h-2 w-full cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-50"
          />
          <p className={hint}>
            Higher quality looks better but makes a larger file. 85 to 92% suits most photos.
          </p>
        </div>
      ) : null}

      <fieldset disabled={disabled}>
        <legend className={fieldLabel}>Background</legend>
        {canBeTransparent ? (
          <label htmlFor={ids.transparent} className="mt-2 flex cursor-pointer items-start gap-3">
            <input
              id={ids.transparent}
              type="checkbox"
              checked={settings.transparent}
              onChange={(event) => set({ transparent: event.target.checked })}
              className="mt-0.5 size-4 accent-primary"
            />
            <span>
              <span className="block text-sm font-medium text-foreground">Keep transparency</span>
              <span className="block text-xs text-muted-foreground">
                Transparent areas{addsBorder ? " and the added border" : ""} stay transparent.
              </span>
            </span>
          </label>
        ) : (
          <p className={hint}>
            JPEG can&apos;t store transparency, so transparent areas
            {addsBorder ? " and the added border" : ""} are filled with this colour.
          </p>
        )}
        {showBackground ? (
          <div className="mt-3 flex items-center gap-3">
            <input
              id={ids.background}
              type="color"
              value={settings.background}
              onChange={(event) => set({ background: event.target.value })}
              className="h-10 w-14 cursor-pointer rounded-lg border border-input bg-background p-1"
            />
            <label htmlFor={ids.background} className="text-sm text-foreground">
              Background colour{" "}
              <span className="font-mono text-xs text-muted-foreground">{settings.background}</span>
            </label>
          </div>
        ) : null}
      </fieldset>
    </div>
  );
}

function NumberField({
  id,
  value,
  onChange,
  invalid,
  describedBy,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid: boolean;
  describedBy: string;
}) {
  return (
    <div className="relative mt-1">
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={cn(control, "pr-9 tabular-nums")}
      />
      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">
        px
      </span>
    </div>
  );
}

function ResizeResult({
  originalFigure,
  source,
  result,
  onAdjust,
  onReset,
}: {
  originalFigure: ReactNode;
  source: SourceImage;
  result: ResizedImage;
  onAdjust: () => void;
  onReset: () => void;
}) {
  const { outcome } = result;
  const outputLabel = formatLabels[outcome.blob.type as OutputMimeType] ?? "Image";
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {originalFigure}
        <ImageFigure
          src={result.url}
          label="Resized"
          alt={`Resized image, ${outcome.width} by ${outcome.height} pixels`}
          badge={
            <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">
              {outcome.width} × {outcome.height}
            </span>
          }
          details={
            <>
              <span className="block truncate font-medium text-foreground">{result.fileName}</span>
              <span>
                {formatBytes(outcome.blob.size)} · {outputLabel} · {outcome.width} ×{" "}
                {outcome.height} px
              </span>
            </>
          }
        />
      </div>
      <DownloadResult
        title={`Resized to ${outcome.width} × ${outcome.height} px`}
        files={[{ blob: outcome.blob, fileName: result.fileName }]}
        originalSize={source.file.size}
        onReset={onReset}
        resetLabel="Resize another image"
      />
      <Button variant="ghost" onClick={onAdjust} className="self-start">
        <SlidersHorizontal aria-hidden="true" />
        Change size and try again
      </Button>
    </div>
  );
}
