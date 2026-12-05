"use client";

import { ExternalLink, FileText, RefreshCw, Scissors, Settings2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { DownloadResult } from "@/components/tools/download-result";
import {
  FileDropzone,
  FileRejectionsAlert,
  type FileRejection,
} from "@/components/tools/file-dropzone";
import { PageOverview } from "@/components/tools/pdf-splitter/page-overview";
import { ProcessingProgress } from "@/components/tools/processing-progress";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { useObjectUrls } from "@/hooks/use-object-urls";
import { formatBytes, MAX_FILE_SIZE_BYTES } from "@/lib/files/validation";
import { ImageProcessingError } from "@/lib/image/processing";
import { type PageSize } from "@/lib/pdf/merge-pdfs";
import { formatPageRanges, parsePageRanges, uniquePages } from "@/lib/pdf/page-ranges";
import { describePdfFileProblem } from "@/lib/pdf/pdf-errors";
import { splitPdfFile, readPdfPageSizes } from "@/lib/pdf/split-client";
import { partFileNames, pdfBaseName } from "@/lib/pdf/split-names";
import { type SplitOutcome } from "@/lib/pdf/split-pdf";
import { defaultRanges, planSplit, type SplitInputs, type SplitMode } from "@/lib/pdf/split-plan";
import { plural } from "@/lib/text";
import { cn } from "@/lib/utils";

type Step = "select" | "reading" | "arrange" | "processing" | "done";

interface SourcePdf {
  file: File;
  pages: PageSize[];
}

const modeOptions: readonly { value: SplitMode; title: string; text: string }[] = [
  { value: "extract", title: "Extract pages", text: "Chosen pages into one new PDF" },
  { value: "single", title: "Every page", text: "One PDF for each page" },
  { value: "every", title: "Every few pages", text: "Equal parts, e.g. 2 pages each" },
  { value: "ranges", title: "Custom ranges", text: "One PDF for each range you type" },
];

const fieldControl =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none transition-[border-color,box-shadow] focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20";

/**
 * The PDF Splitter workspace: choose a PDF → pick pages or a way to split →
 * create the files → download them one by one or as a ZIP. Everything runs
 * with pdf-lib in a Web Worker in this tab; nothing is uploaded.
 */
export function PdfSplitter() {
  const id = useId();
  const objectUrls = useObjectUrls();
  const [step, setStep] = useState<Step>("select");
  const [source, setSource] = useState<SourcePdf | null>(null);
  const [inputs, setInputs] = useState<SplitInputs>({
    mode: "extract",
    selection: "",
    every: "2",
    ranges: "",
  });
  const [problems, setProblems] = useState<FileRejection[]>([]);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ outcome: SplitOutcome; previewUrl: string | null } | null>(
    null,
  );
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  /**
   * Rejections from the same selection as the accepted file (e.g. a second
   * file dropped with it). The dropzone reports them just before the accepted
   * file, so they are kept for that file instead of being cleared by it.
   */
  const batchRejections = useRef<FileRejection[]>([]);

  useEffect(() => () => abortRef.current?.abort(), []);

  function clearResult() {
    if (result?.previewUrl) objectUrls.revoke(result.previewUrl);
    setResult(null);
  }

  function rejectFiles(rejections: FileRejection[]) {
    batchRejections.current = rejections;
    // Only for this selection: forget them once the dropzone's handler returns.
    queueMicrotask(() => {
      batchRejections.current = [];
    });
    setProblems(rejections);
  }

  async function chooseFile(file: File) {
    const carried = batchRejections.current;
    batchRejections.current = [];
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    clearResult();
    setProblems(carried);
    setError(null);
    setStep("reading");
    try {
      const { pages } = await readPdfPageSizes(file, { signal: controller.signal });
      if (controller.signal.aborted) return;
      setSource({ file, pages });
      setInputs({
        mode: "extract",
        selection: "",
        every: "2",
        ranges: defaultRanges(pages.length),
      });
      setStep("arrange");
    } catch (caught) {
      if (caught instanceof ImageProcessingError && caught.code === "aborted") return;
      setProblems([...carried, { fileName: file.name, reason: describePdfFileProblem(caught) }]);
      setStep("select");
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  }

  function reset() {
    abortRef.current?.abort();
    objectUrls.revokeAll();
    setResult(null);
    setSource(null);
    setProblems([]);
    setError(null);
    setProgress(0);
    setStep("select");
  }

  const set = (patch: Partial<SplitInputs>) => {
    clearResult();
    setInputs((current) => ({ ...current, ...patch }));
  };

  if (step === "select" || step === "reading" || !source) {
    return (
      <div className="flex flex-col gap-4">
        {problems.length > 0 ? (
          <FileRejectionsAlert rejections={problems} onDismiss={() => setProblems([])} />
        ) : null}
        {step === "reading" ? (
          <ProcessingProgress label="Reading PDF" detail="Checking the file and counting pages" />
        ) : (
          <FileDropzone
            kind="pdf"
            onFilesAccepted={([file]) => file && chooseFile(file)}
            onFilesRejected={rejectFiles}
            showRejections={false}
            hint={`One PDF file, up to ${formatBytes(MAX_FILE_SIZE_BYTES.pdf)}`}
            title="Choose a PDF to split"
          />
        )}
      </div>
    );
  }

  const pageCount = source.pages.length;
  const base = pdfBaseName(source.file.name);
  const plan = planSplit(inputs, pageCount);
  const processing = step === "processing";

  async function split() {
    if (!source || !plan.ok) return;
    const controller = new AbortController();
    abortRef.current = controller;
    clearResult();
    setError(null);
    setProgress(0);
    setStep("processing");
    const names =
      inputs.mode === "extract"
        ? [partFileNames(base, plan.groups, pageCount)[0]!.replace("-selected-pages", "-extracted")]
        : partFileNames(base, plan.groups, pageCount);
    const parts = plan.groups.map((pages, index) => ({ pages, fileName: names[index]! }));
    try {
      const outcome = await splitPdfFile(
        source.file,
        parts,
        parts.length > 1 ? `${base}-split.zip` : null,
        { onProgress: (f) => setProgress(Math.round(f * 100)), signal: controller.signal },
      );
      if (controller.signal.aborted) return;
      const [only] = outcome.files;
      setResult({
        outcome,
        previewUrl: outcome.files.length === 1 && only ? objectUrls.create(only.blob) : null,
      });
      setStep("done");
    } catch (caught) {
      if (caught instanceof ImageProcessingError && caught.code === "aborted") return;
      setError({ title: "The PDF couldn't be split", message: describePdfFileProblem(caught) });
      setStep("arrange");
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  }

  if (step === "done" && result) {
    const { outcome, previewUrl } = result;
    const single = outcome.files.length === 1 ? outcome.files[0] : undefined;
    return (
      <div className="flex flex-col gap-4">
        <DownloadResult
          title={
            single
              ? `Your PDF is ready: ${plural(single.pageCount, "page")}`
              : `Created ${outcome.files.length} PDF files`
          }
          files={outcome.files.map((f) => ({ blob: f.blob, fileName: f.fileName }))}
          archive={outcome.archive ?? undefined}
          onReset={reset}
          resetLabel="Split another PDF"
        />
        <div className="flex flex-col gap-2 sm:flex-row">
          {previewUrl ? (
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener"
              className={cn(buttonVariants({ variant: "ghost" }), "self-start")}
            >
              <ExternalLink aria-hidden="true" />
              Open the PDF in a new tab
            </a>
          ) : null}
          <Button
            variant="ghost"
            className="self-start"
            onClick={() => {
              clearResult();
              setStep("arrange");
            }}
          >
            <Settings2 aria-hidden="true" />
            Change pages or split method
          </Button>
        </div>
      </div>
    );
  }

  // Page overview state.
  const extractCheck =
    inputs.mode === "extract" && inputs.selection.trim()
      ? parsePageRanges(inputs.selection, pageCount)
      : null;
  const selected = new Set(extractCheck?.ok ? uniquePages(extractCheck.groups) : []);
  const partOf = new Map<number, number>();
  if (plan.ok && inputs.mode !== "extract") {
    plan.groups.forEach((pages, index) => {
      for (const page of pages) if (!partOf.has(page)) partOf.set(page, index + 1);
    });
  }

  function togglePage(page: number) {
    const next = new Set(selected);
    if (next.has(page)) next.delete(page);
    else next.add(page);
    set({ selection: formatPageRanges([...next]) });
  }

  const quick = (pages: number[]) => set({ selection: formatPageRanges(pages) });
  const all = Array.from({ length: pageCount }, (_, i) => i + 1);
  const fieldError = !plan.ok && !plan.empty ? plan.error : null;

  let summary: string;
  if (!plan.ok) summary = plan.empty ? plan.error : "Fix the error above to continue.";
  else if (inputs.mode === "extract") {
    const pages = plan.groups[0]!;
    summary = `Creates 1 PDF with ${plural(pages.length, "page")}: ${formatPageRanges(pages)}.${
      pages.length === pageCount ? " That's every page, so it matches the original." : ""
    }`;
  } else {
    const preview = plan.groups.slice(0, 4).map((pages) => formatPageRanges(pages));
    summary = `Creates ${plural(plan.groups.length, "PDF file")}${
      plan.groups.length > 1 ? ", downloadable one by one or as a ZIP" : ""
    }: pages ${preview.join("; ")}${plan.groups.length > 4 ? "; …" : ""}.`;
  }

  if (pageCount < 2) {
    return (
      <div className="flex flex-col gap-4">
        <Alert variant="info" title="This PDF has only one page">
          {source.file.name} has a single page, so there&apos;s nothing to split. Choose a PDF with
          more pages.
        </Alert>
        <Button variant="outline" size="lg" onClick={reset} className="self-start">
          <RefreshCw aria-hidden="true" />
          Choose another PDF
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {error ? (
        <Alert variant="error" title={error.title} onDismiss={() => setError(null)}>
          {error.message}
        </Alert>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section
          aria-labelledby="split-pages-heading"
          className="flex min-w-0 flex-col gap-4 rounded-2xl border bg-card p-4 shadow-card sm:p-5"
        >
          <div className="flex items-start gap-3">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-destructive-soft text-destructive">
              <FileText className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="split-pages-heading"
                className="truncate text-lg font-semibold"
                title={source.file.name}
              >
                {source.file.name}
              </h2>
              <p className="text-sm text-muted-foreground">
                {formatBytes(source.file.size)} · {plural(pageCount, "page")}
              </p>
            </div>
          </div>
          {inputs.mode === "extract" ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => quick(all)} disabled={processing}>
                Select all
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => quick(all.filter((p) => p % 2 === 1))}
                disabled={processing}
              >
                Odd pages
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => quick(all.filter((p) => p % 2 === 0))}
                disabled={processing}
              >
                Even pages
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => set({ selection: "" })}
                disabled={processing || !inputs.selection}
              >
                Clear
              </Button>
            </div>
          ) : null}
          <div className={cn(pageCount > 60 && "max-h-[28rem] overflow-y-auto pr-1")}>
            <PageOverview
              pages={source.pages}
              variant={inputs.mode === "extract" ? "select" : "parts"}
              selected={selected}
              onToggle={togglePage}
              partOf={partOf}
              disabled={processing}
            />
          </div>
        </section>

        <section
          aria-labelledby="split-settings-heading"
          className="flex flex-col rounded-2xl border bg-card p-4 shadow-card sm:p-5 lg:sticky lg:top-20"
        >
          <h2 id="split-settings-heading" className="flex items-center gap-2 text-lg font-semibold">
            <Scissors className="size-5 text-primary" aria-hidden="true" />
            How to split
          </h2>

          <fieldset disabled={processing} className="mt-4">
            <legend className="sr-only">Split method</legend>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {modeOptions.map((option) => (
                <label
                  key={option.value}
                  className="flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-colors has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:ring-3 has-focus-visible:ring-ring/40"
                >
                  <input
                    type="radio"
                    name={`${id}-mode`}
                    value={option.value}
                    checked={inputs.mode === option.value}
                    onChange={() => set({ mode: option.value })}
                    className="mt-0.5 size-4 shrink-0 accent-primary"
                  />
                  <span>
                    <span className="block text-sm font-medium text-foreground">
                      {option.title}
                    </span>
                    <span className="block text-xs text-muted-foreground">{option.text}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-5">
            {inputs.mode === "extract" ? (
              <TextField
                id={`${id}-selection`}
                label="Pages to extract"
                hint="Click pages, or type numbers and ranges such as 1-3, 5, 8-. Pages keep their original order."
                value={inputs.selection}
                placeholder="e.g. 1-3, 5"
                error={fieldError}
                disabled={processing}
                onChange={(selection) => set({ selection })}
              />
            ) : inputs.mode === "every" ? (
              <TextField
                id={`${id}-every`}
                label="Pages in each file"
                hint={`The last file may have fewer pages. This PDF has ${pageCount}.`}
                value={inputs.every}
                inputMode="numeric"
                error={fieldError}
                disabled={processing}
                onChange={(every) => set({ every })}
              />
            ) : inputs.mode === "ranges" ? (
              <TextField
                id={`${id}-ranges`}
                label="Ranges, one per file"
                hint="Separate files with commas, e.g. 1-3, 4-7, 8- (to the end). Each range becomes its own PDF."
                value={inputs.ranges}
                error={fieldError}
                disabled={processing}
                onChange={(ranges) => set({ ranges })}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                Each of the {pageCount} pages is saved as its own PDF.
              </p>
            )}
          </div>

          <p
            className="mt-4 rounded-lg bg-surface px-3 py-2 text-sm text-muted-foreground"
            aria-live="polite"
          >
            {summary}
          </p>

          {processing ? null : (
            <div className="mt-5 flex flex-col gap-3">
              <Button size="lg" onClick={split} disabled={!plan.ok}>
                <Scissors aria-hidden="true" />
                {inputs.mode === "extract" ? "Extract pages" : "Split PDF"}
              </Button>
              <Button size="lg" variant="outline" onClick={reset}>
                <RefreshCw aria-hidden="true" />
                Choose another PDF
              </Button>
            </div>
          )}
        </section>
      </div>

      {processing ? (
        <ProcessingProgress
          label={inputs.mode === "extract" ? "Extracting pages" : "Splitting PDF"}
          detail={`${source.file.name} · processed on your device`}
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

function TextField({
  id,
  label,
  hint,
  value,
  onChange,
  error,
  disabled,
  placeholder,
  inputMode = "text",
}: {
  id: string;
  label: string;
  hint: string;
  value: string;
  onChange: (value: string) => void;
  error: string | null;
  disabled: boolean;
  placeholder?: string;
  inputMode?: "text" | "numeric";
}) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode={inputMode}
        autoComplete="off"
        spellCheck={false}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
        className={cn(fieldControl, "mt-2 tabular-nums")}
      />
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
      <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted-foreground">
        {hint}
      </p>
    </div>
  );
}
