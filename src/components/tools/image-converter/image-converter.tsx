"use client";

import { RefreshCw, Repeat, Settings2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

import {
  ConvertSettingsForm,
  DEFAULT_CONVERT_SETTINGS,
  type ConvertFormSettings,
} from "@/components/tools/image-converter/convert-settings";
import { inspectFile, type InspectResult } from "@/components/tools/image-converter/inspect-file";
import { SourceList, type SourceItem } from "@/components/tools/image-converter/source-list";
import { formatExtensions } from "@/components/tools/image-shared/formats";
import { ImageFigure } from "@/components/tools/image-shared/image-figure";
import { DownloadResult, type ResultFile } from "@/components/tools/download-result";
import {
  FileDropzone,
  FileRejectionsAlert,
  type FileRejection,
} from "@/components/tools/file-dropzone";
import { ProcessingProgress } from "@/components/tools/processing-progress";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useObjectUrls } from "@/hooks/use-object-urls";
import { zipFiles } from "@/lib/files/zip-client";
import { formatBytes, MAX_FILE_SIZE_BYTES } from "@/lib/files/validation";
import {
  convertedFileName,
  MAX_CONVERT_FILES,
  MAX_CONVERT_TOTAL_BYTES,
  sourceFormatLabels,
} from "@/lib/image/convert-core";
import { convertImage } from "@/lib/image/convert-image";
import { type OutputMimeType } from "@/lib/image/compress-core";
import { canEncode, describeImageError, ImageProcessingError } from "@/lib/image/processing";
import { MAX_SOURCE_PIXELS } from "@/lib/image/worker-protocol";
import { plural } from "@/lib/text";

type Step = "select" | "edit" | "converting" | "done";

interface ConvertedFile extends ResultFile {
  width: number;
  height: number;
  sourceSize: number;
  animated: boolean;
}

interface ConvertResult {
  files: ConvertedFile[];
  archive: ResultFile | null;
  failures: FileRejection[];
  outputType: OutputMimeType;
  /** Object URL of the output, for a single image's preview. */
  previewUrl: string | null;
}

const outputNames: Record<OutputMimeType, string> = {
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "image/webp": "WebP",
};

const limitsHint = `JPG, PNG, WebP, GIF, BMP or AVIF. Up to ${MAX_CONVERT_FILES} images, ${formatBytes(
  MAX_FILE_SIZE_BYTES.convertible,
)} each, ${formatBytes(MAX_CONVERT_TOTAL_BYTES)} in total.`;

function looksLikeJpeg(file: File) {
  return file.type === "image/jpeg" || /\.(jpe?g|jfif)$/i.test(file.name);
}

function describeInspectProblem(result: Extract<InspectResult, { ok: false }>): string {
  if (result.reason === "too-large") {
    return `It has more than ${MAX_SOURCE_PIXELS / 1_000_000} megapixels, which is too large to convert safely in the browser.`;
  }
  if (result.reason === "undecodable" && result.info) {
    return `Your browser can't open this ${sourceFormatLabels[result.info.format]} file. It may be damaged${
      result.info.format === "avif" ? ", or this browser may not support AVIF" : ""
    }.`;
  }
  return "It isn't a JPG, PNG, WebP, GIF, BMP or AVIF image. Files such as HEIC photos can't be opened by most browsers, even when renamed.";
}

function describeConvertFailure(error: unknown): string {
  if (error instanceof ImageProcessingError && error.code === "too-large") {
    return error.detail === "canvas-limit"
      ? "It has more pixels than this browser can convert at full size. Try Chrome, Edge or Firefox, or make it smaller with the Image Resizer first."
      : `It has more than ${MAX_SOURCE_PIXELS / 1_000_000} megapixels, which is too large to convert safely in the browser.`;
  }
  if (error instanceof ImageProcessingError && error.code === "decode-failed") {
    return "Your browser couldn't open it. The file may be damaged.";
  }
  return describeImageError(error, "converted").message;
}

/**
 * The Image Converter workspace: add images → choose the format → convert →
 * download. Everything runs in this browser tab with the Canvas API (in Web
 * Workers where available); nothing is uploaded.
 */
export function ImageConverter() {
  const objectUrls = useObjectUrls();
  const [step, setStep] = useState<Step>("select");
  const [items, setItems] = useState<SourceItem[]>([]);
  const [problems, setProblems] = useState<FileRejection[]>([]);
  const [settings, setSettings] = useState<ConvertFormSettings>(DEFAULT_CONVERT_SETTINGS);
  const [webpSupported, setWebpSupported] = useState(true);
  const [progress, setProgress] = useState({ index: 0, total: 0, percent: 0 });
  const [result, setResult] = useState<ConvertResult | null>(null);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const nextId = useRef(0);
  const queue = useRef<Promise<void>>(Promise.resolve());
  /** Items removed (or reset away) while they were still being checked. */
  const discarded = useRef(new Set<string>());
  /** Once the user picks a format, adding files no longer changes it. */
  const formatChosen = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time browser capability check
    setWebpSupported(canEncode("image/webp"));
  }, []);
  useEffect(() => () => abortRef.current?.abort(), []);

  function clearResult() {
    if (result?.previewUrl) objectUrls.revoke(result.previewUrl);
    setResult(null);
  }

  async function inspect(item: SourceItem) {
    if (discarded.current.has(item.id)) return;
    const checked = await inspectFile(item.file);
    if (discarded.current.has(item.id)) return;
    if (checked.ok) {
      const thumbnailUrl = objectUrls.create(checked.thumbnail);
      setItems((current) =>
        current.map((entry) =>
          entry.id === item.id ? { ...entry, info: checked.info, thumbnailUrl } : entry,
        ),
      );
    } else {
      discarded.current.add(item.id);
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      setProblems((current) => [
        ...current,
        { fileName: item.file.name, reason: describeInspectProblem(checked) },
      ]);
      setAnnouncement(`${item.file.name} couldn't be added.`);
    }
  }

  function addFiles(files: File[]) {
    const added: SourceItem[] = files.map((file) => ({
      id: `convert-${(nextId.current += 1)}`,
      file,
      info: null,
      thumbnailUrl: null,
    }));
    clearResult();
    setError(null);
    // A sensible starting format: JPG photos most often need PNG, anything else JPG.
    if (!formatChosen.current) {
      const allJpeg = [...items.map((item) => item.file), ...files].every(looksLikeJpeg);
      setSettings((current) => ({ ...current, outputType: allJpeg ? "image/png" : "image/jpeg" }));
    }
    setItems((current) => [...current, ...added]);
    setStep("edit");
    setAnnouncement(`${plural(added.length, "image")} added.`);
    // One at a time, so only one image is decoded for its thumbnail at once.
    for (const item of added) {
      queue.current = queue.current.then(() => inspect(item));
    }
  }

  function removeItem(id: string) {
    const item = items.find((entry) => entry.id === id);
    if (!item) return;
    clearResult();
    discarded.current.add(id);
    if (item.thumbnailUrl) objectUrls.revoke(item.thumbnailUrl);
    const remaining = items.length - 1;
    setItems((current) => current.filter((entry) => entry.id !== id));
    setAnnouncement(`${item.file.name} removed. ${plural(remaining, "image")} left.`);
    if (remaining === 0) setStep("select");
  }

  function reset() {
    abortRef.current?.abort();
    for (const item of items) discarded.current.add(item.id);
    objectUrls.revokeAll();
    setItems([]);
    setResult(null);
    setProblems([]);
    setError(null);
    setStep("select");
    setAnnouncement("Cleared. Choose images to start again.");
  }

  function changeSettings(next: ConvertFormSettings) {
    if (next.outputType !== settings.outputType) formatChosen.current = true;
    clearResult();
    setSettings(next);
  }

  const checking = items.some((item) => item.info === null);
  const totalBytes = items.reduce((sum, item) => sum + item.file.size, 0);
  const transparentCount = items.filter((item) => item.info?.mayBeTransparent).length;
  const unsupportedOutput = settings.outputType === "image/webp" && !webpSupported;
  const canConvert = items.length > 0 && !checking && !unsupportedOutput;

  async function convertAll() {
    if (!canConvert) return;
    const controller = new AbortController();
    abortRef.current = controller;
    const queueItems = [...items];
    const { outputType } = settings;
    const total = queueItems.length;
    clearResult();
    setError(null);
    setProblems([]);
    setProgress({ index: 0, total, percent: 0 });
    setStep("converting");

    const taken = new Set<string>();
    const files: ConvertedFile[] = [];
    const failures: FileRejection[] = [];
    try {
      for (const [index, item] of queueItems.entries()) {
        setProgress({ index, total, percent: Math.round((index / total) * 100) });
        try {
          const outcome = await convertImage(
            item.file,
            {
              outputType,
              quality: settings.qualityPercent / 100,
              background: settings.background,
            },
            {
              signal: controller.signal,
              onProgress: (fraction) =>
                setProgress({
                  index,
                  total,
                  percent: Math.round(((index + fraction) / total) * 100),
                }),
            },
          );
          files.push({
            blob: outcome.blob,
            fileName: convertedFileName(item.file.name, formatExtensions[outputType], taken),
            width: outcome.width,
            height: outcome.height,
            sourceSize: item.file.size,
            animated: item.info?.animated ?? false,
          });
        } catch (caught) {
          if (caught instanceof ImageProcessingError && caught.code === "unsupported-output") {
            throw caught; // The same for every file: stop and explain.
          }
          if (caught instanceof ImageProcessingError && caught.code === "aborted") throw caught;
          failures.push({ fileName: item.file.name, reason: describeConvertFailure(caught) });
        }
      }

      if (files.length === 0) {
        setProblems(failures);
        setError({
          title: "No images could be converted",
          message: "See the reasons below. You can remove those files or choose other images.",
        });
        setStep("edit");
        return;
      }

      let archive: ResultFile | null = null;
      if (files.length > 1) {
        setProgress({ index: total - 1, total, percent: 100 });
        const blob = await zipFiles(
          files.map((file) => ({ name: file.fileName, blob: file.blob })),
          { signal: controller.signal },
        );
        archive = { blob, fileName: `converted-${formatExtensions[outputType]}-images.zip` };
      }
      if (controller.signal.aborted) return;
      const [only] = files;
      setResult({
        files,
        archive,
        failures,
        outputType,
        previewUrl: files.length === 1 && only ? objectUrls.create(only.blob) : null,
      });
      setStep("done");
      setAnnouncement(`${plural(files.length, "image")} converted.`);
    } catch (caught) {
      if (caught instanceof ImageProcessingError && caught.code === "aborted") return;
      setError(describeImageError(caught, "converted"));
      setStep("edit");
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  }

  const liveRegion = (
    <p className="sr-only" aria-live="polite" role="status">
      {announcement}
    </p>
  );
  const problemsAlert =
    problems.length > 0 ? (
      <FileRejectionsAlert rejections={problems} onDismiss={() => setProblems([])} />
    ) : null;

  if (step === "select" || items.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        {liveRegion}
        {problemsAlert}
        <FileDropzone
          kind="convertible"
          multiple
          maxFiles={MAX_CONVERT_FILES}
          maxFilesMessage={`Up to ${MAX_CONVERT_FILES} images can be converted at once.`}
          totalBytes={{ used: 0, max: MAX_CONVERT_TOTAL_BYTES }}
          hint={limitsHint}
          onFilesAccepted={addFiles}
          onFilesRejected={setProblems}
          showRejections={false}
          title="Choose images to convert"
        />
      </div>
    );
  }

  if (step === "done" && result) {
    return (
      <ConvertDone
        result={result}
        liveRegion={liveRegion}
        onAdjust={() => {
          clearResult();
          setStep("edit");
        }}
        onReset={reset}
      />
    );
  }

  const converting = step === "converting";
  const remaining = MAX_CONVERT_FILES - items.length;

  return (
    <div className="flex flex-col gap-6">
      {liveRegion}
      {error ? (
        <Alert variant="error" title={error.title} onDismiss={() => setError(null)}>
          {error.message}
        </Alert>
      ) : null}
      {problemsAlert}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
        <section
          aria-labelledby="converter-images-heading"
          className="flex min-w-0 flex-col gap-4 rounded-2xl border bg-card p-4 shadow-card sm:p-5"
        >
          <div>
            <h2 id="converter-images-heading" className="text-lg font-semibold">
              {plural(items.length, "image")}
            </h2>
            <p className="text-sm text-muted-foreground">{formatBytes(totalBytes)} in total</p>
          </div>
          <SourceList
            items={items}
            outputType={settings.outputType}
            onRemove={removeItem}
            disabled={converting}
          />
          {remaining > 0 ? (
            <FileDropzone
              kind="convertible"
              multiple
              compact
              maxFiles={remaining}
              maxFilesMessage={`Up to ${MAX_CONVERT_FILES} images can be converted at once, so only ${remaining} more can be added.`}
              totalBytes={{ used: totalBytes, max: MAX_CONVERT_TOTAL_BYTES }}
              title="Add more images"
              hint={`${plural(remaining, "more image")} can be added, ${formatBytes(
                Math.max(0, MAX_CONVERT_TOTAL_BYTES - totalBytes),
              )} left`}
              onFilesAccepted={addFiles}
              onFilesRejected={setProblems}
              showRejections={false}
              disabled={converting}
            />
          ) : (
            <p className="rounded-xl bg-surface px-4 py-3 text-sm text-muted-foreground">
              You&apos;ve added the maximum of {MAX_CONVERT_FILES} images. Remove one to add
              another.
            </p>
          )}
        </section>

        <section
          aria-labelledby="converter-settings-heading"
          className="flex min-w-0 flex-col rounded-2xl border bg-card p-4 shadow-card sm:p-5 lg:sticky lg:top-20"
        >
          <h2
            id="converter-settings-heading"
            className="flex items-center gap-2 text-lg font-semibold"
          >
            <Settings2 className="size-5 text-primary" aria-hidden="true" />
            Output format
          </h2>
          <div className="mt-4">
            <ConvertSettingsForm
              settings={settings}
              onChange={changeSettings}
              webpSupported={webpSupported}
              transparentCount={transparentCount}
              disabled={converting}
            />
          </div>
          {converting ? null : (
            <div className="mt-5 flex flex-col gap-3">
              <Button size="lg" onClick={() => void convertAll()} disabled={!canConvert}>
                <Repeat aria-hidden="true" />
                {items.length === 1
                  ? `Convert to ${outputNames[settings.outputType]}`
                  : `Convert ${items.length} images to ${outputNames[settings.outputType]}`}
              </Button>
              {checking ? (
                <p className="text-center text-xs text-muted-foreground" aria-live="polite">
                  Checking images…
                </p>
              ) : null}
              <Button variant="outline" onClick={reset}>
                <RefreshCw aria-hidden="true" />
                Start over
              </Button>
            </div>
          )}
        </section>
      </div>

      {converting ? (
        <ProcessingProgress
          label={
            progress.total > 1
              ? `Converting image ${Math.min(progress.index + 1, progress.total)} of ${progress.total}`
              : "Converting image"
          }
          detail={`${items[progress.index]?.file.name ?? ""} · processed on your device`}
          value={progress.percent}
          onCancel={() => {
            abortRef.current?.abort();
            setStep("edit");
          }}
        />
      ) : null}
    </div>
  );
}

function ConvertDone({
  result,
  liveRegion,
  onAdjust,
  onReset,
}: {
  result: ConvertResult;
  liveRegion: ReactNode;
  onAdjust: () => void;
  onReset: () => void;
}) {
  const { files, failures } = result;
  const [only] = files;
  const sourceTotal = files.reduce((sum, file) => sum + file.sourceSize, 0);
  const animated = files.filter((file) => file.animated).length;
  const label = outputNames[result.outputType];

  return (
    <div className="flex flex-col gap-4">
      {liveRegion}
      {failures.length > 0 ? (
        <Alert
          variant="warning"
          title={
            failures.length === 1
              ? "1 image couldn't be converted"
              : `${failures.length} images couldn't be converted`
          }
        >
          <ul className="flex flex-col gap-1">
            {failures.map((failure, index) => (
              <li key={`${failure.fileName}-${index}`}>
                <span className="font-medium text-foreground">{failure.fileName}: </span>
                {failure.reason}
              </li>
            ))}
          </ul>
        </Alert>
      ) : null}
      <div className={only && result.previewUrl ? "grid gap-6 lg:grid-cols-2" : "flex flex-col"}>
        {only && result.previewUrl ? (
          <ImageFigure
            src={result.previewUrl}
            label={`Converted to ${outputNames[result.outputType]}`}
            alt={`Converted image, ${only.width} by ${only.height} pixels`}
            details={
              <>
                <span className="block truncate font-medium text-foreground">{only.fileName}</span>
                <span>
                  {only.width} × {only.height} px · {formatBytes(only.blob.size)}
                </span>
              </>
            }
          />
        ) : null}
        <div className="flex min-w-0 flex-col gap-4">
          <DownloadResult
            title={
              files.length === 1
                ? `Converted to ${label}`
                : `${plural(files.length, "image")} converted to ${label}`
            }
            files={files}
            archive={result.archive ?? undefined}
            originalSize={sourceTotal}
            onReset={onReset}
            resetLabel="Convert other images"
          />
          {animated > 0 ? (
            <Alert variant="info" title="Only the first frame was kept">
              {animated === 1 ? "One image was animated" : `${animated} images were animated`}.{" "}
              {label} can&apos;t store animation here, so the first frame was converted.
            </Alert>
          ) : null}
          <Button variant="outline" onClick={onAdjust} className="self-start">
            <Settings2 aria-hidden="true" />
            Change format and convert again
          </Button>
          <p className="text-sm text-muted-foreground">
            Need a smaller file? Try the{" "}
            <Link href="/tools/image-compressor" className="font-medium text-primary underline">
              Image Compressor
            </Link>{" "}
            or the{" "}
            <Link href="/tools/image-resizer" className="font-medium text-primary underline">
              Image Resizer
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
