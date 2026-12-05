"use client";

import { ArrowDownAZ, ExternalLink, FileText, RefreshCw, Settings2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { DownloadResult } from "@/components/tools/download-result";
import {
  FileDropzone,
  FileRejectionsAlert,
  type FileRejection,
} from "@/components/tools/file-dropzone";
import { ImageList, type ListImage } from "@/components/tools/jpg-to-pdf/image-list";
import {
  DEFAULT_PDF_SETTINGS,
  PdfSettingsForm,
  resolveMargin,
  type PdfFormSettings,
} from "@/components/tools/jpg-to-pdf/pdf-settings";
import { prepareImage } from "@/components/tools/jpg-to-pdf/prepare-image";
import { ProcessingProgress } from "@/components/tools/processing-progress";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { useObjectUrls } from "@/hooks/use-object-urls";
import { sanitizeFileName } from "@/lib/files/download";
import { formatBytes } from "@/lib/files/validation";
import { describeImageError, ImageProcessingError } from "@/lib/image/processing";
import { MAX_SOURCE_PIXELS } from "@/lib/image/worker-protocol";
import { imagesToPdf } from "@/lib/pdf/create-pdf";
import { type ImagesToPdfOutcome } from "@/lib/pdf/images-to-pdf";
import {
  MAX_PDF_IMAGE_BYTES,
  MAX_PDF_IMAGES,
  MAX_PDF_TOTAL_BYTES,
  pdfLimitsText,
} from "@/lib/pdf/images-to-pdf-protocol";
import { plural } from "@/lib/text";
import { cn } from "@/lib/utils";

type Step = "select" | "arrange" | "processing" | "done";

interface PdfResult {
  outcome: ImagesToPdfOutcome;
  fileName: string;
  url: string;
}

function baseName(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot > 0 ? fileName.slice(0, dot) : fileName;
}

/** Why a file was dropped while reading it. */
function describePrepareError(error: unknown): string {
  if (error instanceof ImageProcessingError && error.code === "too-large") {
    return `It has more than ${MAX_SOURCE_PIXELS / 1_000_000} megapixels, which is too large to process safely in the browser.`;
  }
  return "It couldn't be read as an image. The file may be damaged or not really a JPG, PNG or WebP file.";
}

/**
 * The JPG to PDF workspace: add images → arrange → choose page settings →
 * create the PDF → download. Everything runs in this browser tab with pdf-lib;
 * nothing is uploaded.
 */
export function JpgToPdf() {
  const objectUrls = useObjectUrls();
  const [step, setStep] = useState<Step>("select");
  const [images, setImages] = useState<ListImage[]>([]);
  const [problems, setProblems] = useState<FileRejection[]>([]);
  const [settings, setSettings] = useState<PdfFormSettings>(DEFAULT_PDF_SETTINGS);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<PdfResult | null>(null);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const nextId = useRef(0);
  const queue = useRef<Promise<void>>(Promise.resolve());
  /** Images removed (or reset away) while their thumbnail was still being made. */
  const discarded = useRef(new Set<string>());
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  function clearResult() {
    if (result) objectUrls.revoke(result.url);
    setResult(null);
  }

  async function prepare(image: ListImage) {
    if (discarded.current.has(image.id)) return;
    try {
      const prepared = await prepareImage(image.file);
      if (discarded.current.has(image.id)) return;
      const thumbnailUrl = objectUrls.create(prepared.thumbnail);
      setImages((current) =>
        current.map((item) =>
          item.id === image.id
            ? {
                ...item,
                status: "ready",
                thumbnailUrl,
                width: prepared.width,
                height: prepared.height,
              }
            : item,
        ),
      );
    } catch (caught) {
      if (discarded.current.has(image.id)) return;
      setImages((current) => current.filter((item) => item.id !== image.id));
      setProblems((current) => [
        ...current,
        { fileName: image.file.name, reason: describePrepareError(caught) },
      ]);
      setAnnouncement(`${image.file.name} couldn't be added.`);
    }
  }

  function addProblems(rejections: FileRejection[]) {
    // Replace rather than append: each new selection starts a fresh list.
    // The error alert has role="alert", so screen readers announce it.
    setProblems(rejections);
  }

  function addFiles(files: File[]) {
    const added: ListImage[] = files.map((file) => ({
      id: `image-${(nextId.current += 1)}`,
      file,
      status: "loading",
    }));
    clearResult();
    setError(null);
    setImages((current) => [...current, ...added]);
    setStep("arrange");
    setAnnouncement(`${plural(added.length, "image")} added.`);
    // One at a time, so only one full-size image is decoded at once.
    for (const image of added) {
      queue.current = queue.current.then(() => prepare(image));
    }
  }

  function moveImage(from: number, to: number) {
    clearResult();
    setImages((current) => {
      const next = [...current];
      const [moved] = next.splice(from, 1);
      if (moved) next.splice(to, 0, moved);
      return next;
    });
    const name = images[from]?.file.name ?? "Image";
    setAnnouncement(`${name} moved to page ${to + 1} of ${images.length}.`);
  }

  function removeImage(index: number) {
    const image = images[index];
    if (!image) return;
    clearResult();
    discarded.current.add(image.id);
    if (image.thumbnailUrl) objectUrls.revoke(image.thumbnailUrl);
    const remaining = images.length - 1;
    setImages((current) => current.filter((item) => item.id !== image.id));
    setAnnouncement(`${image.file.name} removed. ${plural(remaining, "image")} left.`);
    if (remaining === 0) setStep("select");
  }

  function sortByName() {
    clearResult();
    const collator = new Intl.Collator(undefined, {
      numeric: true,
      sensitivity: "base",
    });
    setImages((current) => [...current].sort((a, b) => collator.compare(a.file.name, b.file.name)));
    setAnnouncement("Images sorted by file name.");
  }

  function reset() {
    abortRef.current?.abort();
    for (const image of images) discarded.current.add(image.id);
    objectUrls.revokeAll();
    setImages([]);
    setResult(null);
    setProblems([]);
    setError(null);
    setProgress(0);
    setStep("select");
    setAnnouncement("Cleared. Choose images to start again.");
  }

  const totalBytes = images.reduce((sum, image) => sum + image.file.size, 0);
  const loading = images.some((image) => image.status === "loading");
  const margin = resolveMargin(settings);
  const canCreate = images.length > 0 && !loading && "mm" in margin;
  const first = images[0];

  async function createPdf() {
    if (!canCreate || !("mm" in margin)) return;
    const controller = new AbortController();
    abortRef.current = controller;
    clearResult();
    setError(null);
    setProgress(0);
    setStep("processing");

    const fileName = sanitizeFileName(
      images.length === 1 && first ? `${baseName(first.file.name)}.pdf` : "images.pdf",
    );
    try {
      const outcome = await imagesToPdf(
        images.map((image) => image.file),
        {
          pageSize: settings.pageSize,
          orientation: settings.orientation,
          marginMm: margin.mm,
          title: baseName(fileName),
        },
        {
          onProgress: (f) => setProgress(Math.round(f * 100)),
          signal: controller.signal,
        },
      );
      if (controller.signal.aborted) return;
      setResult({ outcome, fileName, url: objectUrls.create(outcome.blob) });
      setStep("done");
    } catch (caught) {
      if (caught instanceof ImageProcessingError && caught.code === "aborted") return;
      setError(describePdfError(caught, images));
      setStep("arrange");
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

  // Also covers every added file turning out to be unreadable.
  if (step === "select" || (images.length === 0 && step === "arrange")) {
    return (
      <div className="flex flex-col gap-4">
        {liveRegion}
        {problemsAlert}
        <FileDropzone
          kind="image"
          multiple
          maxFiles={MAX_PDF_IMAGES}
          maxSizeBytes={MAX_PDF_IMAGE_BYTES}
          maxFilesMessage={`A PDF can have up to ${MAX_PDF_IMAGES} images.`}
          totalBytes={{ used: 0, max: MAX_PDF_TOTAL_BYTES }}
          hint={`JPG, PNG or WebP. ${pdfLimitsText}`}
          onFilesAccepted={addFiles}
          onFilesRejected={addProblems}
          showRejections={false}
          title="Choose images to convert"
        />
      </div>
    );
  }

  if (step === "done" && result) {
    const { outcome } = result;
    return (
      <div className="flex flex-col gap-4">
        {liveRegion}
        <DownloadResult
          title={`Your PDF is ready: ${plural(outcome.pageCount, "page")}`}
          files={[{ blob: outcome.blob, fileName: result.fileName }]}
          onReset={reset}
          resetLabel="Convert other images"
        />
        {outcome.convertedCount > 0 ? (
          <Alert variant="info" title="Some images were converted">
            {plural(outcome.convertedCount, "image")} (WebP, or a format PDF can&apos;t hold
            directly) {outcome.convertedCount === 1 ? "was" : "were"} converted to JPEG or PNG at
            high quality. JPG and PNG files are added unchanged.
            {outcome.downscaledCount > 0
              ? ` ${plural(outcome.downscaledCount, "very large image")} also had to be reduced to about 16.7 megapixels.`
              : ""}
          </Alert>
        ) : null}
        <div className="flex flex-col gap-2 sm:flex-row">
          <a
            href={result.url}
            target="_blank"
            rel="noopener"
            className={cn(buttonVariants({ variant: "ghost" }), "self-start")}
          >
            <ExternalLink aria-hidden="true" />
            Open the PDF in a new tab
          </a>
          <Button
            variant="ghost"
            className="self-start"
            onClick={() => {
              clearResult();
              setStep("arrange");
            }}
          >
            <Settings2 aria-hidden="true" />
            Change order or settings
          </Button>
        </div>
      </div>
    );
  }

  const processing = step === "processing";
  const remaining = MAX_PDF_IMAGES - images.length;

  return (
    <div className="flex flex-col gap-6">
      {liveRegion}
      {problemsAlert}
      {error ? (
        <Alert variant="error" title={error.title} onDismiss={() => setError(null)}>
          {error.message}
        </Alert>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
        <section
          aria-labelledby="pdf-images-heading"
          className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-card sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="pdf-images-heading" className="text-lg font-semibold">
                {plural(images.length, "image")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {formatBytes(totalBytes)} · Each image becomes one page, in this order.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={sortByName}
              disabled={processing || images.length < 2}
            >
              <ArrowDownAZ aria-hidden="true" />
              Sort by name
            </Button>
          </div>

          <ImageList
            images={images}
            onMove={moveImage}
            onRemove={removeImage}
            disabled={processing}
          />

          {remaining > 0 ? (
            <FileDropzone
              kind="image"
              multiple
              compact
              maxFiles={remaining}
              maxSizeBytes={MAX_PDF_IMAGE_BYTES}
              maxFilesMessage={`A PDF can have up to ${MAX_PDF_IMAGES} images, so only ${remaining} more can be added.`}
              totalBytes={{ used: totalBytes, max: MAX_PDF_TOTAL_BYTES }}
              title="Add more images"
              hint={`${plural(remaining, "more image")} can be added, ${formatBytes(
                Math.max(0, MAX_PDF_TOTAL_BYTES - totalBytes),
              )} left`}
              onFilesAccepted={addFiles}
              onFilesRejected={addProblems}
              showRejections={false}
              disabled={processing}
            />
          ) : (
            <p className="rounded-xl bg-surface px-4 py-3 text-sm text-muted-foreground">
              You&apos;ve added the maximum of {MAX_PDF_IMAGES} images. Remove one to add another.
            </p>
          )}
        </section>

        <section
          aria-labelledby="pdf-settings-heading"
          className="flex flex-col rounded-2xl border bg-card p-4 shadow-card sm:p-5 lg:sticky lg:top-20"
        >
          <h2 id="pdf-settings-heading" className="flex items-center gap-2 text-lg font-semibold">
            <Settings2 className="size-5 text-primary" aria-hidden="true" />
            Page settings
          </h2>
          <div className="mt-4">
            <PdfSettingsForm
              settings={settings}
              onChange={(next) => {
                clearResult();
                setSettings(next);
              }}
              disabled={processing}
              preview={
                first?.thumbnailUrl && first.width && first.height
                  ? {
                      url: first.thumbnailUrl,
                      width: first.width,
                      height: first.height,
                    }
                  : undefined
              }
            />
          </div>
          {processing ? null : (
            <div className="mt-5 flex flex-col gap-3">
              <Button size="lg" onClick={createPdf} disabled={!canCreate}>
                <FileText aria-hidden="true" />
                Create PDF
              </Button>
              {loading ? (
                <p className="text-center text-xs text-muted-foreground" aria-live="polite">
                  Reading images…
                </p>
              ) : null}
              <Button size="lg" variant="outline" onClick={reset}>
                <RefreshCw aria-hidden="true" />
                Start over
              </Button>
            </div>
          )}
        </section>
      </div>

      {processing ? (
        <ProcessingProgress
          label="Creating PDF"
          detail={`${plural(images.length, "image")} · processed on your device`}
          value={progress}
          onCancel={() => {
            abortRef.current?.abort();
            setStep("arrange");
          }}
        />
      ) : null}
    </div>
  );
}

function describePdfError(
  error: unknown,
  images: readonly ListImage[],
): { title: string; message: string } {
  const index =
    error instanceof ImageProcessingError && error.detail !== undefined
      ? Number(error.detail)
      : Number.NaN;
  const image = Number.isInteger(index) ? images[index] : undefined;
  if (image && error instanceof ImageProcessingError) {
    const { message } = describeImageError(error, "added to a PDF");
    return {
      title: `${image.file.name} (page ${index + 1}) couldn't be added`,
      message: `${message} You can remove it and create the PDF without it.`,
    };
  }
  return {
    title: "The PDF couldn't be created",
    message:
      "Your device may have run out of memory. Close other tabs, or create the PDF with fewer or smaller images, then try again.",
  };
}
