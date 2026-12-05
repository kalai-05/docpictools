"use client";

import { useId } from "react";

import { type OutputMimeType } from "@/lib/image/compress-core";

export interface ConvertFormSettings {
  outputType: OutputMimeType;
  qualityPercent: number;
  background: string;
}

export const DEFAULT_CONVERT_SETTINGS: ConvertFormSettings = {
  outputType: "image/jpeg",
  qualityPercent: 92,
  background: "#ffffff",
};

const formatOptions: readonly { type: OutputMimeType; title: string; text: string }[] = [
  {
    type: "image/jpeg",
    title: "JPG",
    text: "Photos, smallest files, works everywhere. No transparency.",
  },
  { type: "image/png", title: "PNG", text: "Lossless and keeps transparency. Larger files." },
  {
    type: "image/webp",
    title: "WebP",
    text: "Small files and keeps transparency. Modern apps and sites.",
  },
];

const fieldLabel = "text-sm font-medium text-foreground";

interface ConvertSettingsFormProps {
  settings: ConvertFormSettings;
  onChange: (settings: ConvertFormSettings) => void;
  webpSupported: boolean;
  /** How many added images may have transparent areas. */
  transparentCount: number;
  disabled?: boolean;
}

export function ConvertSettingsForm({
  settings,
  onChange,
  webpSupported,
  transparentCount,
  disabled = false,
}: ConvertSettingsFormProps) {
  const id = useId();
  const set = (patch: Partial<ConvertFormSettings>) => onChange({ ...settings, ...patch });
  const lossy = settings.outputType !== "image/png";
  const jpeg = settings.outputType === "image/jpeg";

  return (
    <div className="flex flex-col gap-6">
      <fieldset disabled={disabled}>
        <legend className={fieldLabel}>Convert to</legend>
        <div className="mt-2 grid gap-2">
          {formatOptions.map((option) => {
            const unavailable = option.type === "image/webp" && !webpSupported;
            return (
              <label
                key={option.type}
                className="flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors has-checked:border-primary has-checked:bg-primary-soft has-disabled:cursor-not-allowed has-disabled:opacity-60 has-focus-visible:ring-3 has-focus-visible:ring-ring/40"
              >
                <input
                  type="radio"
                  name={`${id}-format`}
                  value={option.type}
                  checked={settings.outputType === option.type}
                  onChange={() => set({ outputType: option.type })}
                  disabled={unavailable}
                  className="mt-0.5 size-4 accent-primary"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    {option.title}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {unavailable ? "This browser can't save WebP images." : option.text}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {lossy ? (
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor={`${id}-quality`} className={fieldLabel}>
              Quality
            </label>
            <output
              htmlFor={`${id}-quality`}
              className="text-sm font-semibold text-primary tabular-nums"
            >
              {settings.qualityPercent}%
            </output>
          </div>
          <input
            id={`${id}-quality`}
            type="range"
            min={10}
            max={100}
            step={1}
            value={settings.qualityPercent}
            onChange={(event) => set({ qualityPercent: Number(event.target.value) })}
            disabled={disabled}
            aria-valuetext={`${settings.qualityPercent} percent`}
            aria-describedby={`${id}-quality-hint`}
            className="mt-3 h-2 w-full cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-50"
          />
          <p id={`${id}-quality-hint`} className="mt-1.5 text-xs text-muted-foreground">
            Higher looks better but makes larger files. 85 to 92% suits most photos.
          </p>
        </div>
      ) : null}

      {jpeg ? (
        <div>
          <div className="flex items-center gap-3">
            <input
              id={`${id}-background`}
              type="color"
              value={settings.background}
              onChange={(event) => set({ background: event.target.value })}
              disabled={disabled}
              aria-describedby={`${id}-background-hint`}
              className="h-10 w-14 cursor-pointer rounded-lg border border-input bg-background p-1 disabled:opacity-50"
            />
            <label htmlFor={`${id}-background`} className={fieldLabel}>
              Background for transparent areas{" "}
              <span className="font-mono text-xs font-normal text-muted-foreground">
                {settings.background}
              </span>
            </label>
          </div>
          <p id={`${id}-background-hint`} className="mt-1.5 text-xs text-muted-foreground">
            JPG can&apos;t store transparency, so transparent areas are filled with this colour.
            {transparentCount > 0
              ? ` ${transparentCount === 1 ? "One" : transparentCount} of your images may have transparent areas.`
              : " None of your images seem to have any."}
          </p>
        </div>
      ) : null}

      <p className="rounded-lg bg-surface px-3 py-2 text-xs text-muted-foreground">
        The size in pixels stays the same. Photos are turned the right way up, and metadata such as
        camera details and location isn&apos;t copied.
      </p>
    </div>
  );
}
