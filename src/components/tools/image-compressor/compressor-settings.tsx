"use client";

import { useId } from "react";

import {
  formatLabels,
  resolveOutputType,
  type OutputChoice,
} from "@/components/tools/image-shared/formats";
import { type OutputMimeType } from "@/lib/image/compress-core";
import { formatBytes } from "@/lib/files/validation";
import { cn } from "@/lib/utils";

export type CompressionMode = "quality" | "target";

export interface CompressorSettingsValue {
  mode: CompressionMode;
  /** 10 to 100 */
  qualityPercent: number;
  /** Raw text of the target input, validated on submit. */
  targetKb: string;
  output: OutputChoice;
  keepDimensions: boolean;
}

interface CompressorSettingsProps {
  value: CompressorSettingsValue;
  onChange: (value: CompressorSettingsValue) => void;
  inputType: OutputMimeType;
  originalSize: number;
  webpSupported: boolean;
  /** Validation message for the target size field, if any. */
  targetError?: string | null;
  disabled?: boolean;
}

const fieldLabel = "text-sm font-medium text-foreground";
const hint = "mt-1.5 text-xs text-muted-foreground";
const control =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none transition-[border-color,box-shadow] focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20";

export function CompressorSettings({
  value,
  onChange,
  inputType,
  originalSize,
  webpSupported,
  targetError,
  disabled = false,
}: CompressorSettingsProps) {
  const ids = {
    mode: useId(),
    quality: useId(),
    qualityHint: useId(),
    target: useId(),
    targetHint: useId(),
    targetError: useId(),
    output: useId(),
    outputHint: useId(),
    keep: useId(),
  };
  const set = (patch: Partial<CompressorSettingsValue>) => onChange({ ...value, ...patch });

  const outputType = resolveOutputType(value.output, inputType);
  const isPng = outputType === "image/png";
  const webpBlocked = outputType === "image/webp" && !webpSupported;
  const originalKb = Math.max(1, Math.round(originalSize / 1024));

  return (
    <div className="flex flex-col gap-6">
      <fieldset disabled={disabled}>
        <legend className={fieldLabel}>Compression method</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {(
            [
              { mode: "quality", title: "Quality", text: "Pick a quality level" },
              { mode: "target", title: "Target size", text: "Aim for a size in KB" },
            ] as const
          ).map((option) => (
            <label
              key={option.mode}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:ring-3 has-focus-visible:ring-ring/40",
                disabled && "cursor-not-allowed opacity-60",
              )}
            >
              <input
                type="radio"
                name={ids.mode}
                value={option.mode}
                checked={value.mode === option.mode}
                onChange={() => set({ mode: option.mode })}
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

      {value.mode === "quality" ? (
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor={ids.quality} className={fieldLabel}>
              Quality
            </label>
            <output
              htmlFor={ids.quality}
              className="text-sm font-semibold text-primary tabular-nums"
            >
              {isPng ? "Lossless" : `${value.qualityPercent}%`}
            </output>
          </div>
          <input
            id={ids.quality}
            type="range"
            min={10}
            max={100}
            step={1}
            value={value.qualityPercent}
            onChange={(event) => set({ qualityPercent: Number(event.target.value) })}
            disabled={disabled || isPng}
            aria-valuetext={`${value.qualityPercent} percent`}
            aria-describedby={ids.qualityHint}
            className="mt-3 h-2 w-full cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-50"
          />
          <div
            className="mt-1 flex justify-between text-xs text-muted-foreground"
            aria-hidden="true"
          >
            <span>Smaller file</span>
            <span>Better quality</span>
          </div>
          <p id={ids.qualityHint} className={hint}>
            {isPng
              ? "PNG is lossless, so quality can't be lowered. Choose JPEG or WebP below for a much smaller file, or use a target size."
              : "70 to 85% keeps photos looking sharp while saving a lot of space."}
          </p>
        </div>
      ) : (
        <div>
          <label htmlFor={ids.target} className={fieldLabel}>
            Target size
          </label>
          <div className="relative mt-2">
            <input
              id={ids.target}
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={value.targetKb}
              onChange={(event) => set({ targetKb: event.target.value })}
              disabled={disabled}
              aria-invalid={targetError ? true : undefined}
              aria-describedby={
                targetError ? `${ids.targetHint} ${ids.targetError}` : ids.targetHint
              }
              className={cn(control, "pr-12")}
            />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">
              KB
            </span>
          </div>
          {targetError ? (
            <p id={ids.targetError} className="mt-1.5 text-xs font-medium text-destructive">
              {targetError}
            </p>
          ) : null}
          <p id={ids.targetHint} className={hint}>
            The original is {formatBytes(originalSize)} ({originalKb.toLocaleString("en")} KB). 1 KB
            = 1,024 bytes. The result is measured, and you&apos;ll be told if the target can&apos;t
            be reached.
          </p>
          <label htmlFor={ids.keep} className="mt-4 flex cursor-pointer items-start gap-3">
            <input
              id={ids.keep}
              type="checkbox"
              checked={value.keepDimensions}
              onChange={(event) => set({ keepDimensions: event.target.checked })}
              disabled={disabled}
              className="mt-0.5 size-4 accent-primary"
            />
            <span>
              <span className="block text-sm font-medium text-foreground">
                Keep original dimensions
              </span>
              <span className="block text-xs text-muted-foreground">
                When off, width and height may be reduced if quality alone can&apos;t reach the
                target.
              </span>
            </span>
          </label>
        </div>
      )}

      <div>
        <label htmlFor={ids.output} className={fieldLabel}>
          Output format
        </label>
        <select
          id={ids.output}
          value={value.output}
          onChange={(event) => set({ output: event.target.value as OutputChoice })}
          disabled={disabled}
          aria-describedby={ids.outputHint}
          className={cn(control, "mt-2")}
        >
          <option value="original">Same as original ({formatLabels[inputType]})</option>
          <option value="image/jpeg">JPEG</option>
          <option value="image/webp" disabled={!webpSupported}>
            WebP{webpSupported ? "" : " (not supported by this browser)"}
          </option>
          <option value="image/png">PNG</option>
        </select>
        <p id={ids.outputHint} className={cn(hint, webpBlocked && "font-medium text-destructive")}>
          {webpBlocked
            ? "This browser can't save WebP images. Choose JPEG or PNG."
            : outputType === "image/jpeg" && inputType !== "image/jpeg"
              ? "JPEG doesn't support transparency: transparent areas become white."
              : "WebP usually gives the smallest files and works in all modern browsers."}
        </p>
      </div>
    </div>
  );
}
