"use client";

import { useEffect, useState, type ReactNode } from "react";

import { DownloadResult, type ResultFile } from "@/components/tools/download-result";
import { FileDropzone } from "@/components/tools/file-dropzone";
import { ProcessingProgress } from "@/components/tools/processing-progress";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useNotify } from "@/components/ui/toast";
import { deriveFileName } from "@/lib/files/download";

type DemoStep = "select" | "processing" | "done";

/**
 * Interactive preview of the tool workflow components. Processing is
 * simulated with a timer: no real image or PDF work happens here.
 */
export function ComponentShowcase() {
  const notify = useNotify();
  const [step, setStep] = useState<DemoStep>("select");
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<ResultFile[]>([]);

  useEffect(() => {
    if (step !== "processing" || !file) return;
    let current = 0;
    const timer = setInterval(() => {
      current = Math.min(100, current + 12);
      setProgress(current);
      if (current === 100) {
        clearInterval(timer);
        // A placeholder output roughly half the input size.
        const output = new Blob([new Uint8Array(Math.max(1, Math.round(file.size / 2)))], {
          type: file.type,
        });
        setResult([{ blob: output, fileName: deriveFileName(file.name, "sample") }]);
        setStep("done");
        notify.success("Done", { description: "This was a simulated run." });
      }
    }, 300);
    return () => clearInterval(timer);
  }, [step, file, notify]);

  function reset() {
    setStep("select");
    setFile(null);
    setProgress(0);
    setResult([]);
  }

  return (
    <div className="flex flex-col gap-16">
      <ShowcaseBlock
        title="Tool workflow"
        description="Dropzone, then progress, then download. Pick any JPG, PNG or WebP image to step through it. Processing is simulated."
      >
        {step === "select" ? (
          <FileDropzone
            kind="image"
            onFilesAccepted={([accepted]) => {
              if (!accepted) return;
              setFile(accepted);
              setProgress(0);
              setStep("processing");
            }}
          />
        ) : null}
        {step === "processing" && file ? (
          <ProcessingProgress
            label="Compressing image"
            detail={file.name}
            value={progress}
            onCancel={() => {
              reset();
              notify.info("Cancelled");
            }}
          />
        ) : null}
        {step === "done" && file ? (
          <DownloadResult files={result} originalSize={file.size} onReset={reset} />
        ) : null}
      </ShowcaseBlock>

      <ShowcaseBlock
        title="Dropzone, multiple PDFs"
        description="Shows the multi-file hint and limits."
      >
        <FileDropzone
          kind="pdf"
          multiple
          maxFiles={10}
          onFilesAccepted={(files) => notify.success(`${files.length} file(s) accepted`)}
        />
      </ShowcaseBlock>

      <ShowcaseBlock title="Progress states">
        <div className="grid gap-4 lg:grid-cols-2">
          <ProcessingProgress label="Merging PDFs" detail="File 2 of 5" value={40} />
          <ProcessingProgress label="Preparing files" detail="Reading pages" />
        </div>
      </ShowcaseBlock>

      <ShowcaseBlock title="Inline alerts">
        <div className="grid gap-3">
          <Alert variant="info" title="Tip">
            For the smallest files, convert photos to WebP before compressing.
          </Alert>
          <Alert variant="success" title="All pages extracted">
            12 pages were saved as separate files.
          </Alert>
          <Alert variant="warning" title="Large file">
            This PDF is 80 MB. Processing may be slow on older phones.
          </Alert>
          <Alert
            variant="error"
            title="This PDF is password protected"
            action={
              <Button variant="outline" size="sm">
                Choose another file
              </Button>
            }
          >
            Remove the password in your PDF reader, then try again.
          </Alert>
        </div>
      </ShowcaseBlock>

      <ShowcaseBlock title="Toast notifications">
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => notify.success("File downloaded")}>
            Success
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              notify.error("Couldn't read this file", {
                description: "The file may be damaged. Try another one.",
              })
            }
          >
            Error
          </Button>
          <Button variant="outline" onClick={() => notify.info("Settings reset")}>
            Info
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              notify.warning("Some images were skipped", {
                description: "HEIC is not supported yet.",
              })
            }
          >
            Warning
          </Button>
        </div>
      </ShowcaseBlock>

      <ShowcaseBlock title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button variant="link">Link</Button>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
          <Button disabled>Disabled</Button>
        </div>
      </ShowcaseBlock>
    </div>
  );
}

function ShowcaseBlock({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}
