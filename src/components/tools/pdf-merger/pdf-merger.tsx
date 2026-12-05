"use client";

import { ArrowDownAZ, Combine, ExternalLink, ListOrdered, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { DownloadResult } from "@/components/tools/download-result";
import {
  FileDropzone,
  FileRejectionsAlert,
  type FileRejection,
} from "@/components/tools/file-dropzone";
import { PdfFileList, type ListPdf } from "@/components/tools/pdf-merger/pdf-file-list";
import { ProcessingProgress } from "@/components/tools/processing-progress";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { useObjectUrls } from "@/hooks/use-object-urls";
import { formatBytes } from "@/lib/files/validation";
import { ImageProcessingError } from "@/lib/image/processing";
import { inspectPdfFile, mergePdfFiles } from "@/lib/pdf/merge-client";
import { type MergeOutcome } from "@/lib/pdf/merge-pdfs";
import {
  MAX_MERGE_FILE_BYTES,
  MAX_MERGE_FILES,
  MAX_MERGE_TOTAL_BYTES,
  mergeLimitsText,
} from "@/lib/pdf/merge-protocol";
import { describePdfFileProblem } from "@/lib/pdf/pdf-errors";
import { plural } from "@/lib/text";
import { cn } from "@/lib/utils";

type Step = "select" | "arrange" | "processing" | "done";

interface MergeResult {
  outcome: MergeOutcome;
  fileName: string;
  url: string;
}

const OUTPUT_NAME = "merged.pdf";

/**
 * The PDF Merger workspace: add PDFs → put them in order → merge → download.
 * Files are checked and merged with pdf-lib in a Web Worker in this tab;
 * nothing is uploaded.
 */
export function PdfMerger() {
  const objectUrls = useObjectUrls();
  const [step, setStep] = useState<Step>("select");
  const [files, setFiles] = useState<ListPdf[]>([]);
  const [problems, setProblems] = useState<FileRejection[]>([]);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<MergeResult | null>(null);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const nextId = useRef(0);
  const queue = useRef<Promise<void>>(Promise.resolve());
  /** Files removed (or reset away) while still being checked. */
  const discarded = useRef(new Set<string>());
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  function clearResult() {
    if (result) objectUrls.revoke(result.url);
    setResult(null);
  }

  async function inspect(item: ListPdf) {
    if (discarded.current.has(item.id)) return;
    try {
      const info = await inspectPdfFile(item.file);
      if (discarded.current.has(item.id)) return;
      setFiles((current) =>
        current.map((entry) =>
          entry.id === item.id ? { ...entry, status: "ready", info } : entry,
        ),
      );
    } catch (caught) {
      if (discarded.current.has(item.id)) return;
      setFiles((current) => current.filter((entry) => entry.id !== item.id));
      setProblems((current) => [
        ...current,
        { fileName: item.file.name, reason: describePdfFileProblem(caught) },
      ]);
      setAnnouncement(`${item.file.name} couldn't be added.`);
    }
  }

  function addFiles(added: File[]) {
    const items: ListPdf[] = added.map((file) => ({
      id: `pdf-${(nextId.current += 1)}`,
      file,
      status: "loading",
    }));
    clearResult();
    setError(null);
    setFiles((current) => [...current, ...items]);
    setStep("arrange");
    setAnnouncement(`${plural(items.length, "file")} added.`);
    // One at a time, so only one PDF is parsed at once.
    for (const item of items) queue.current = queue.current.then(() => inspect(item));
  }

  function moveFile(from: number, to: number) {
    clearResult();
    setFiles((current) => {
      const next = [...current];
      const [moved] = next.splice(from, 1);
      if (moved) next.splice(to, 0, moved);
      return next;
    });
    const name = files[from]?.file.name ?? "File";
    setAnnouncement(`${name} moved to position ${to + 1} of ${files.length}.`);
  }

  function removeFile(index: number) {
    const item = files[index];
    if (!item) return;
    clearResult();
    discarded.current.add(item.id);
    const remaining = files.length - 1;
    setFiles((current) => current.filter((entry) => entry.id !== item.id));
    setAnnouncement(`${item.file.name} removed. ${plural(remaining, "file")} left.`);
    if (remaining === 0) setStep("select");
  }

  function sortByName() {
    clearResult();
    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
    setFiles((current) => [...current].sort((a, b) => collator.compare(a.file.name, b.file.name)));
    setAnnouncement("Files sorted by name.");
  }

  function reset() {
    abortRef.current?.abort();
    for (const item of files) discarded.current.add(item.id);
    objectUrls.revokeAll();
    setFiles([]);
    setResult(null);
    setProblems([]);
    setError(null);
    setProgress(0);
    setStep("select");
    setAnnouncement("Cleared. Choose PDF files to start again.");
  }

  const totalBytes = files.reduce((sum, item) => sum + item.file.size, 0);
  const totalPages = files.reduce((sum, item) => sum + (item.info?.pageCount ?? 0), 0);
  const checking = files.some((item) => item.status === "loading");
  const canMerge = files.length >= 2 && !checking;

  async function merge() {
    if (!canMerge) return;
    const controller = new AbortController();
    abortRef.current = controller;
    clearResult();
    setError(null);
    setProgress(0);
    setStep("processing");
    try {
      const outcome = await mergePdfFiles(
        files.map((item) => item.file),
        { onProgress: (f) => setProgress(Math.round(f * 100)), signal: controller.signal },
      );
      if (controller.signal.aborted) return;
      setResult({ outcome, fileName: OUTPUT_NAME, url: objectUrls.create(outcome.blob) });
      setStep("done");
    } catch (caught) {
      if (caught instanceof ImageProcessingError && caught.code === "aborted") return;
      const index =
        caught instanceof ImageProcessingError && caught.detail !== undefined
          ? Number(caught.detail)
          : Number.NaN;
      const item = Number.isInteger(index) ? files[index] : undefined;
      setError(
        item
          ? {
              title: `${item.file.name} (file ${index + 1}) couldn't be merged`,
              message: `${describePdfFileProblem(caught)} You can remove it and merge the others.`,
            }
          : {
              title: "The PDFs couldn't be merged",
              message:
                "Your device may have run out of memory. Close other tabs, or merge fewer or smaller files, then try again.",
            },
      );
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

  // Also covers every added file turning out to be unusable.
  if (step === "select" || (files.length === 0 && step === "arrange")) {
    return (
      <div className="flex flex-col gap-4">
        {liveRegion}
        {problemsAlert}
        <FileDropzone
          kind="pdf"
          multiple
          maxFiles={MAX_MERGE_FILES}
          maxSizeBytes={MAX_MERGE_FILE_BYTES}
          maxFilesMessage={`Up to ${MAX_MERGE_FILES} PDFs can be merged at once.`}
          totalBytes={{ used: 0, max: MAX_MERGE_TOTAL_BYTES }}
          hint={`PDF files. ${mergeLimitsText}`}
          onFilesAccepted={addFiles}
          onFilesRejected={setProblems}
          showRejections={false}
          title="Choose PDF files to merge"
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
          title={`Merged ${plural(outcome.fileCount, "file")} into one PDF: ${plural(outcome.pageCount, "page")}`}
          files={[{ blob: outcome.blob, fileName: result.fileName }]}
          onReset={reset}
          resetLabel="Merge other files"
        />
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
            <ListOrdered aria-hidden="true" />
            Change the order
          </Button>
        </div>
      </div>
    );
  }

  const processing = step === "processing";
  const remaining = MAX_MERGE_FILES - files.length;

  return (
    <div className="flex flex-col gap-6">
      {liveRegion}
      {problemsAlert}
      {error ? (
        <Alert variant="error" title={error.title} onDismiss={() => setError(null)}>
          {error.message}
        </Alert>
      ) : null}

      <section
        aria-labelledby="merge-files-heading"
        className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-card sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="merge-files-heading" className="text-lg font-semibold">
              {plural(files.length, "file")}
              {totalPages > 0 ? `, ${plural(totalPages, "page")}` : ""}
            </h2>
            <p className="text-sm text-muted-foreground">
              {formatBytes(totalBytes)} · Files are joined from top to bottom.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={sortByName}
            disabled={processing || files.length < 2}
          >
            <ArrowDownAZ aria-hidden="true" />
            Sort by name
          </Button>
        </div>

        <PdfFileList files={files} onMove={moveFile} onRemove={removeFile} disabled={processing} />

        {remaining > 0 ? (
          <FileDropzone
            kind="pdf"
            multiple
            compact
            maxFiles={remaining}
            maxSizeBytes={MAX_MERGE_FILE_BYTES}
            maxFilesMessage={`Up to ${MAX_MERGE_FILES} PDFs can be merged at once, so only ${remaining} more can be added.`}
            totalBytes={{ used: totalBytes, max: MAX_MERGE_TOTAL_BYTES }}
            title="Add more PDFs"
            hint={`${plural(remaining, "more file")} can be added, ${formatBytes(
              Math.max(0, MAX_MERGE_TOTAL_BYTES - totalBytes),
            )} left`}
            onFilesAccepted={addFiles}
            onFilesRejected={setProblems}
            showRejections={false}
            disabled={processing}
          />
        ) : (
          <p className="rounded-xl bg-surface px-4 py-3 text-sm text-muted-foreground">
            You&apos;ve added the maximum of {MAX_MERGE_FILES} files. Remove one to add another.
          </p>
        )}

        {processing ? null : (
          <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center">
            <Button size="lg" onClick={merge} disabled={!canMerge} className="sm:min-w-48">
              <Combine aria-hidden="true" />
              Merge PDFs
            </Button>
            <Button size="lg" variant="outline" onClick={reset}>
              <RefreshCw aria-hidden="true" />
              Start over
            </Button>
            <p className="text-sm text-muted-foreground sm:ml-auto" aria-live="polite">
              {checking
                ? "Checking files…"
                : files.length < 2
                  ? "Add at least one more PDF to merge."
                  : `Ready to merge ${plural(totalPages, "page")}.`}
            </p>
          </div>
        )}
      </section>

      {processing ? (
        <ProcessingProgress
          label="Merging PDFs"
          detail={`${plural(files.length, "file")} · processed on your device`}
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
