"use client";

import { ImageIcon, RefreshCw, SlidersHorizontal } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import {
  CompressorSettings,
  type CompressorSettingsValue,
} from "@/components/tools/image-compressor/compressor-settings";
import {
  formatExtensions,
  formatLabels,
  inferImageType,
  resolveOutputType,
} from "@/components/tools/image-shared/formats";
import { ImageFigure } from "@/components/tools/image-shared/image-figure";
import { DownloadResult } from "@/components/tools/download-result";
import { FileDropzone } from "@/components/tools/file-dropzone";
import { ProcessingProgress } from "@/components/tools/processing-progress";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useObjectUrls } from "@/hooks/use-object-urls";
import { type CompressOutcome, type OutputMimeType } from "@/lib/image/compress-core";
import { compressImage } from "@/lib/image/compress-image";
import { canEncode, describeImageError, ImageProcessingError } from "@/lib/image/processing";
import { MAX_SOURCE_PIXELS } from "@/lib/image/worker-protocol";
import { deriveFileName } from "@/lib/files/download";
import { formatBytes } from "@/lib/files/validation";

interface SourceImage {
  file: File;
  type: OutputMimeType;
  url: string;
  width: number | null;
  height: number | null;
}

interface CompressedImage {
  outcome: CompressOutcome;
  url: string;
  fileName: string;
  targetBytes: number | null;
}

type Step = "select" | "settings" | "processing" | "done";

const DEFAULT_SETTINGS: CompressorSettingsValue = {
  mode: "quality",
  qualityPercent: 80,
  targetKb: "",
  output: "original",
  keepDimensions: false,
};

/** Quality ceiling in target-size mode: above this, files grow with no visible gain. */
const TARGET_MODE_MAX_QUALITY = 0.92;

/**
 * The Image Compressor workspace: choose → configure → compress → download.
 * Everything runs in this browser tab; the image is never uploaded.
 */
export function ImageCompressor() {
  const objectUrls = useObjectUrls();
  const [step, setStep] = useState<Step>("select");
  const [source, setSource] = useState<SourceImage | null>(null);
  const [settings, setSettings] = useState<CompressorSettingsValue>(DEFAULT_SETTINGS);
  const [targetError, setTargetError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<CompressedImage | null>(null);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const [webpSupported, setWebpSupported] = useState(true);
  const abortRef = useRef<AbortController | null>(null);

  // Encoder support can only be detected in the browser, after hydration.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time browser capability check
    setWebpSupported(canEncode("image/webp"));
  }, []);

  // Cancel any running compression when the component unmounts.
  useEffect(() => () => abortRef.current?.abort(), []);

  const tooManyPixels =
    source?.width != null &&
    source.height != null &&
    source.width * source.height > MAX_SOURCE_PIXELS;

  function clearResult() {
    if (result) objectUrls.revoke(result.url);
    setResult(null);
  }

  function selectFile(file: File) {
    const type = inferImageType(file);
    if (!type) return; // The dropzone has already rejected unsupported files.
    clearResult();
    if (source) objectUrls.revoke(source.url);
    setError(null);
    setTargetError(null);
    setSource({ file, type, url: objectUrls.create(file), width: null, height: null });
    // Suggest half the original size as a starting target.
    setSettings((current) => ({
      ...current,
      targetKb: String(Math.max(1, Math.round(file.size / 1024 / 2))),
    }));
    setStep("settings");
  }

  function reset() {
    abortRef.current?.abort();
    clearResult();
    if (source) objectUrls.revoke(source.url);
    setSource(null);
    setError(null);
    setTargetError(null);
    setProgress(0);
    setStep("select");
  }

  function backToSettings() {
    clearResult();
    setError(null);
    setStep("settings");
  }

  function readTargetBytes(): number | null | "invalid" {
    if (settings.mode !== "target") return null;
    const kb = Number(settings.targetKb);
    if (!settings.targetKb.trim() || !Number.isFinite(kb) || kb < 1) return "invalid";
    return Math.floor(kb * 1024);
  }

  async function startCompression() {
    if (!source) return;
    const targetBytes = readTargetBytes();
    if (targetBytes === "invalid") {
      setTargetError("Enter a target size of at least 1 KB.");
      return;
    }
    setTargetError(null);
    setError(null);

    const outputType = resolveOutputType(settings.output, source.type);
    const controller = new AbortController();
    abortRef.current = controller;
    setProgress(0);
    setStep("processing");

    try {
      const outcome = await compressImage(
        source.file,
        {
          outputType,
          quality: targetBytes === null ? settings.qualityPercent / 100 : TARGET_MODE_MAX_QUALITY,
          targetBytes,
          keepDimensions: settings.keepDimensions,
        },
        {
          onProgress: (fraction) => setProgress(Math.round(fraction * 100)),
          signal: controller.signal,
        },
      );
      if (controller.signal.aborted) return;
      setResult({
        outcome,
        url: objectUrls.create(outcome.blob),
        fileName: deriveFileName(source.file.name, "compressed", formatExtensions[outputType]),
        targetBytes,
      });
      setStep("done");
    } catch (caught) {
      if (caught instanceof ImageProcessingError && caught.code === "aborted") return;
      setError(describeImageError(caught, "compressed"));
      setStep("settings");
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  }

  function cancel() {
    abortRef.current?.abort();
    setStep("settings");
  }

  if (step === "select" || !source) {
    return (
      <FileDropzone
        kind="image"
        onFilesAccepted={([file]) => file && selectFile(file)}
        title="Choose an image to compress"
      />
    );
  }

  const dimensions =
    source.width && source.height ? `${source.width} × ${source.height} px` : "Reading size…";
  const originalFigure = (
    <ImageFigure
      src={source.url}
      label="Original"
      alt={`Original image: ${source.file.name}`}
      onLoad={(image) =>
        setSource((current) =>
          current && current.url === source.url
            ? { ...current, width: image.naturalWidth, height: image.naturalHeight }
            : current,
        )
      }
      details={
        <>
          <span className="block truncate font-medium text-foreground">{source.file.name}</span>
          <span>
            {formatBytes(source.file.size)} · {formatLabels[source.type]} · {dimensions}
          </span>
        </>
      }
    />
  );

  if (step === "done" && result) {
    return (
      <CompressionResult
        source={source}
        result={result}
        originalFigure={originalFigure}
        onAdjust={backToSettings}
        onReset={reset}
      />
    );
  }

  const outputType = resolveOutputType(settings.output, source.type);
  const canCompress = !tooManyPixels && !(outputType === "image/webp" && !webpSupported);

  return (
    <div className="flex flex-col gap-6">
      {error ? (
        <Alert variant="error" title={error.title} onDismiss={() => setError(null)}>
          {error.message}
        </Alert>
      ) : null}
      {tooManyPixels ? (
        <Alert variant="error" title="This image has too many pixels">
          It is {dimensions}. Images up to {MAX_SOURCE_PIXELS / 1_000_000} megapixels can be
          compressed safely in the browser. Resize it first, then try again.
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        {originalFigure}

        <section
          aria-labelledby="compressor-settings-heading"
          className="flex flex-col rounded-2xl border bg-card p-5 shadow-card sm:p-6"
        >
          <h2
            id="compressor-settings-heading"
            className="flex items-center gap-2 text-lg font-semibold"
          >
            <SlidersHorizontal className="size-5 text-primary" aria-hidden="true" />
            Settings
          </h2>
          <div className="mt-5 flex-1">
            <CompressorSettings
              value={settings}
              onChange={(next) => {
                setSettings(next);
                if (targetError) setTargetError(null);
              }}
              inputType={source.type}
              originalSize={source.file.size}
              webpSupported={webpSupported}
              targetError={targetError}
              disabled={step === "processing"}
            />
          </div>
          {step === "processing" ? null : (
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button
                size="lg"
                onClick={startCompression}
                disabled={!canCompress}
                className="sm:flex-1"
              >
                <ImageIcon aria-hidden="true" />
                Compress image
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
          label="Compressing image"
          detail={`${source.file.name} · processed on your device`}
          value={progress}
          onCancel={cancel}
        />
      ) : null}
    </div>
  );
}

interface CompressionResultProps {
  source: SourceImage;
  result: CompressedImage;
  originalFigure: ReactNode;
  onAdjust: () => void;
  onReset: () => void;
}

function CompressionResult({
  source,
  result,
  originalFigure,
  onAdjust,
  onReset,
}: CompressionResultProps) {
  const { outcome, targetBytes } = result;
  const originalSize = source.file.size;
  const compressedSize = outcome.blob.size;
  const reduction = Math.round(((originalSize - compressedSize) / originalSize) * 100);
  const notSmaller = compressedSize >= originalSize;
  const outputLabel = formatLabels[outcome.blob.type as OutputMimeType] ?? "Image";

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {originalFigure}
        <ImageFigure
          src={result.url}
          label="Compressed"
          alt={`Compressed image: ${result.fileName}`}
          badge={
            reduction > 0 ? (
              <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success">
                {reduction}% smaller
              </span>
            ) : null
          }
          details={
            <>
              <span className="block truncate font-medium text-foreground">{result.fileName}</span>
              <span>
                {formatBytes(compressedSize)} · {outputLabel} · {outcome.width} × {outcome.height}{" "}
                px
                {outcome.quality !== null ? ` · quality ${Math.round(outcome.quality * 100)}%` : ""}
              </span>
            </>
          }
        />
      </div>

      <div className="flex flex-col gap-3" aria-live="polite">
        {targetBytes !== null && outcome.targetMet === true ? (
          <Alert variant="success" title="Target size reached">
            The compressed file is {formatBytes(compressedSize)} (
            {compressedSize.toLocaleString("en")} bytes), at or below your{" "}
            {formatBytes(targetBytes)} target. This was measured on the actual file.
          </Alert>
        ) : null}
        {targetBytes !== null && outcome.targetMet === false ? (
          <Alert variant="warning" title="The target size couldn't be reached">
            The smallest file this image could be compressed to is {formatBytes(compressedSize)},
            which is above your {formatBytes(targetBytes)} target.{" "}
            {outcome.width === source.width && outcome.height === source.height
              ? "Turn off “Keep original dimensions”, choose WebP, or set a larger target."
              : "Try WebP or set a larger target."}
          </Alert>
        ) : null}
        {notSmaller ? (
          <Alert variant="warning" title="The result isn't smaller than the original">
            This image is already well optimised for these settings. Try a lower quality, a target
            size, or the WebP format. You can still download the result.
          </Alert>
        ) : null}
        {outcome.resizedForTarget ? (
          <Alert variant="info" title="Dimensions were reduced">
            To reach the target size, the image was resized to {outcome.width} × {outcome.height}{" "}
            px. Turn on &ldquo;Keep original dimensions&rdquo; to prevent this.
          </Alert>
        ) : null}
        {outcome.downscaledForDevice ? (
          <Alert variant="info" title="Resized to fit your browser's limits">
            This image was too large for your browser to process at full size, so it was resized to{" "}
            {outcome.width} × {outcome.height} px.
          </Alert>
        ) : null}
      </div>

      <DownloadResult
        title={
          notSmaller ? "Your file is ready" : `Saved ${formatBytes(originalSize - compressedSize)}`
        }
        files={[{ blob: outcome.blob, fileName: result.fileName }]}
        originalSize={originalSize}
        onReset={onReset}
        resetLabel="Compress another image"
      />
      <Button variant="ghost" onClick={onAdjust} className="self-start">
        <SlidersHorizontal aria-hidden="true" />
        Change settings and try again
      </Button>
    </div>
  );
}
