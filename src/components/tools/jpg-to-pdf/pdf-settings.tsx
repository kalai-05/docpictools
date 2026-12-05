"use client";

import { useId } from "react";

import {
  computePageLayout,
  MAX_MARGIN_MM,
  validateMargin,
  type OrientationChoice,
  type PageSizeChoice,
} from "@/lib/pdf/page-layout";
import { cn } from "@/lib/utils";

export type MarginChoice = "none" | "small" | "large" | "custom";

export interface PdfFormSettings {
  pageSize: PageSizeChoice;
  orientation: OrientationChoice;
  margin: MarginChoice;
  /** Custom margin as typed, in millimetres. */
  customMargin: string;
}

export const DEFAULT_PDF_SETTINGS: PdfFormSettings = {
  pageSize: "a4",
  orientation: "auto",
  margin: "small",
  customMargin: "15",
};

const PRESET_MARGINS: Record<Exclude<MarginChoice, "custom">, number> = {
  none: 0,
  small: 10,
  large: 20,
};

/** The margin in millimetres, or an error message for an invalid custom value. */
export function resolveMargin(settings: PdfFormSettings): { mm: number } | { error: string } {
  if (settings.margin !== "custom") return { mm: PRESET_MARGINS[settings.margin] };
  const check = validateMargin(settings.customMargin);
  return check.ok ? { mm: check.value } : { error: check.error };
}

const pageSizeOptions: readonly {
  value: PageSizeChoice;
  title: string;
  text: string;
}[] = [
  { value: "a4", title: "A4", text: "210 × 297 mm" },
  { value: "letter", title: "US Letter", text: "8.5 × 11 in" },
  { value: "image", title: "Same as image", text: "Page fits each image" },
];

const orientationOptions: readonly {
  value: OrientationChoice;
  title: string;
  text: string;
}[] = [
  { value: "auto", title: "Automatic", text: "Matches each image" },
  { value: "portrait", title: "Portrait", text: "Tall pages" },
  { value: "landscape", title: "Landscape", text: "Wide pages" },
];

const marginOptions: readonly {
  value: MarginChoice;
  title: string;
  text: string;
}[] = [
  { value: "none", title: "None", text: "Edge to edge" },
  { value: "small", title: "Small", text: "10 mm" },
  { value: "large", title: "Large", text: "20 mm" },
  { value: "custom", title: "Custom", text: "Your value" },
];

const legend = "text-sm font-medium text-foreground";

function RadioCards<T extends string>({
  name,
  options,
  value,
  onChange,
  columns,
}: {
  name: string;
  options: readonly { value: T; title: string; text: string }[];
  value: T;
  onChange: (value: T) => void;
  columns: string;
}) {
  return (
    <div className={cn("mt-2 grid gap-2", columns)}>
      {options.map((option) => (
        <label
          key={option.value}
          className="flex cursor-pointer items-start gap-2 rounded-xl border p-2.5 transition-colors has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:ring-3 has-focus-visible:ring-ring/40 has-disabled:cursor-not-allowed has-disabled:opacity-50"
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="mt-0.5 size-4 shrink-0 accent-primary"
          />
          <span className="min-w-0">
            <span className="block text-sm font-medium text-foreground">{option.title}</span>
            <span className="block text-xs text-muted-foreground">{option.text}</span>
          </span>
        </label>
      ))}
    </div>
  );
}

interface PdfSettingsFormProps {
  settings: PdfFormSettings;
  onChange: (settings: PdfFormSettings) => void;
  disabled?: boolean;
  /** First image, for the page preview. */
  preview?: { url: string; width: number; height: number };
}

export function PdfSettingsForm({ settings, onChange, disabled, preview }: PdfSettingsFormProps) {
  const id = useId();
  const set = (patch: Partial<PdfFormSettings>) => onChange({ ...settings, ...patch });
  const margin = resolveMargin(settings);
  const marginError = "error" in margin ? margin.error : null;
  const fixedPage = settings.pageSize !== "image";

  return (
    <div className="flex flex-col gap-5">
      <fieldset disabled={disabled}>
        <legend className={legend}>Page size</legend>
        <RadioCards
          name={`${id}-size`}
          options={pageSizeOptions}
          value={settings.pageSize}
          onChange={(pageSize) => set({ pageSize })}
          columns="grid-cols-1 sm:grid-cols-3 lg:grid-cols-1"
        />
      </fieldset>

      <fieldset disabled={disabled || !fixedPage} aria-describedby={`${id}-orientation-hint`}>
        <legend className={legend}>Orientation</legend>
        <RadioCards
          name={`${id}-orientation`}
          options={orientationOptions}
          value={settings.orientation}
          onChange={(orientation) => set({ orientation })}
          columns="grid-cols-1 sm:grid-cols-3 lg:grid-cols-1"
        />
        <p id={`${id}-orientation-hint`} className="mt-1.5 text-xs text-muted-foreground">
          {fixedPage
            ? "Automatic makes wide images landscape and tall images portrait."
            : "Each page takes the shape of its image, so orientation doesn't apply."}
        </p>
      </fieldset>

      <fieldset disabled={disabled}>
        <legend className={legend}>Margins</legend>
        <RadioCards
          name={`${id}-margin`}
          options={marginOptions}
          value={settings.margin}
          onChange={(value) => set({ margin: value })}
          columns="grid-cols-2 sm:grid-cols-4 lg:grid-cols-2"
        />
        {settings.margin === "custom" ? (
          <div className="mt-3">
            <label htmlFor={`${id}-custom`} className="text-xs text-muted-foreground">
              Margin on each side (0 to {MAX_MARGIN_MM} mm)
            </label>
            <div className="relative mt-1 max-w-40">
              <input
                id={`${id}-custom`}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={settings.customMargin}
                onChange={(event) => set({ customMargin: event.target.value })}
                aria-invalid={marginError ? true : undefined}
                aria-describedby={marginError ? `${id}-custom-error` : undefined}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 pr-10 text-sm text-foreground tabular-nums shadow-xs outline-none transition-[border-color,box-shadow] focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/30 aria-invalid:border-destructive aria-invalid:ring-destructive/20"
              />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">
                mm
              </span>
            </div>
            {marginError ? (
              <p id={`${id}-custom-error`} className="mt-1.5 text-xs font-medium text-destructive">
                {marginError}
              </p>
            ) : null}
          </div>
        ) : null}
      </fieldset>

      {preview && !marginError ? (
        <PagePreview settings={settings} marginMm={"mm" in margin ? margin.mm : 0} {...preview} />
      ) : null}
    </div>
  );
}

/** A to-scale sketch of page 1, so the effect of size, orientation and margins is visible. */
function PagePreview({
  settings,
  marginMm,
  url,
  width,
  height,
}: {
  settings: PdfFormSettings;
  marginMm: number;
  url: string;
  width: number;
  height: number;
}) {
  const layout = computePageLayout(width, height, { ...settings, marginMm });
  const box = 140;
  const scale = box / Math.max(layout.pageWidth, layout.pageHeight);
  const pct = (value: number, of: number) => `${(value / of) * 100}%`;
  return (
    <figure className="flex items-center gap-4 rounded-xl bg-surface p-3">
      <div className="flex size-[140px] shrink-0 items-center justify-center" aria-hidden="true">
        <div
          className="relative bg-white shadow-card ring-1 ring-border"
          style={{
            width: layout.pageWidth * scale,
            height: layout.pageHeight * scale,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob URL thumbnail */}
          <img
            src={url}
            alt=""
            className="absolute"
            style={{
              left: pct(layout.x, layout.pageWidth),
              // PDF y runs upwards; CSS top runs downwards.
              top: pct(layout.pageHeight - layout.y - layout.height, layout.pageHeight),
              width: pct(layout.width, layout.pageWidth),
              height: pct(layout.height, layout.pageHeight),
            }}
          />
        </div>
      </div>
      <figcaption className="text-xs text-muted-foreground">
        <span className="block text-sm font-medium text-foreground">Page 1 preview</span>
        {describePage(layout.pageWidth, layout.pageHeight, settings.pageSize)}
      </figcaption>
    </figure>
  );
}

function describePage(widthPt: number, heightPt: number, size: PageSizeChoice): string {
  const mm = (pt: number) => Math.round((pt * 25.4) / 72);
  const shape = widthPt > heightPt ? "landscape" : widthPt < heightPt ? "portrait" : "square";
  const name = size === "a4" ? "A4" : size === "letter" ? "US Letter" : "Image size";
  return `${name}, ${shape}, ${mm(widthPt)} × ${mm(heightPt)} mm`;
}
