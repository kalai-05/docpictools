"use client";

import { useId } from "react";

import {
  backgroundSwatches,
  findPhotoPreset,
  photoPresetGroups,
} from "@/components/tools/passport-photo/presets";
import {
  DEFAULT_DPI,
  resolvePhotoSize,
  SIZE_RANGES,
  unitLabels,
  type PhotoSizeInput,
  type SizeUnit,
} from "@/lib/image/photo-size";
import { cn } from "@/lib/utils";

export type PhotoFormat = "image/jpeg" | "image/png";

export interface PhotoSettingsValue {
  presetId: string;
  size: PhotoSizeInput;
  background: string;
  format: PhotoFormat;
}

export const DEFAULT_PHOTO_SETTINGS: PhotoSettingsValue = {
  presetId: "35x45mm",
  size: { unit: "mm", width: "35", height: "45", dpi: String(DEFAULT_DPI) },
  background: "#ffffff",
  format: "image/jpeg",
};

const label = "text-sm font-medium text-foreground";
const control =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none transition-[border-color,box-shadow] focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20";

interface PhotoSettingsProps {
  value: PhotoSettingsValue;
  onChange: (value: PhotoSettingsValue) => void;
  disabled?: boolean;
}

export function PhotoSettings({ value, onChange, disabled = false }: PhotoSettingsProps) {
  const id = useId();
  const check = resolvePhotoSize(value.size);
  const errors = check.ok ? {} : check.errors;
  const physical = value.size.unit !== "px";
  const isSwatch = backgroundSwatches.some((swatch) => swatch.value === value.background);

  const setSize = (patch: Partial<PhotoSizeInput>) =>
    onChange({ ...value, presetId: "custom", size: { ...value.size, ...patch } });

  function choosePreset(presetId: string) {
    const preset = findPhotoPreset(presetId);
    if (!preset) {
      onChange({ ...value, presetId: "custom" });
      return;
    }
    onChange({
      ...value,
      presetId,
      size: { ...value.size, unit: preset.unit, width: preset.width, height: preset.height },
    });
  }

  function changeUnit(unit: SizeUnit) {
    // Convert the typed values so switching units keeps the same size where possible.
    const from = value.size.unit;
    const dpi = Number(value.size.dpi) || DEFAULT_DPI;
    const inInches = (text: string) => {
      const n = Number(text.replace(",", "."));
      if (!Number.isFinite(n) || n <= 0) return null;
      return from === "mm" ? n / 25.4 : from === "in" ? n : n / dpi;
    };
    const convert = (text: string) => {
      const inches = inInches(text);
      if (inches === null) return text;
      if (unit === "px") return String(Math.round(inches * dpi));
      if (unit === "mm") return String(Math.round(inches * 25.4 * 10) / 10);
      return String(Math.round(inches * 100) / 100);
    };
    setSize({ unit, width: convert(value.size.width), height: convert(value.size.height) });
  }

  const describedBy = (field: "width" | "height") =>
    [
      errors[field] ? `${id}-${field}-error` : null,
      errors.total ? `${id}-total` : null,
      `${id}-pixels`,
    ]
      .filter(Boolean)
      .join(" ");

  return (
    <div className="flex flex-col gap-5">
      <div>
        <label htmlFor={`${id}-preset`} className={label}>
          Photo size
        </label>
        <select
          id={`${id}-preset`}
          value={value.presetId}
          onChange={(event) => choosePreset(event.target.value)}
          disabled={disabled}
          className={cn(control, "mt-2")}
        >
          {photoPresetGroups.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.presets.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </optgroup>
          ))}
          <option value="custom">Custom size</option>
        </select>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Sizes are listed by dimensions only. Check the exact size your application needs.
        </p>
      </div>

      <fieldset disabled={disabled}>
        <legend className={label}>Dimensions</legend>
        <div className="mt-2 grid grid-cols-[1fr_1fr_6.5rem] items-start gap-2">
          <div>
            <label htmlFor={`${id}-width`} className="text-xs text-muted-foreground">
              Width
            </label>
            <input
              id={`${id}-width`}
              type="text"
              inputMode={physical ? "decimal" : "numeric"}
              autoComplete="off"
              value={value.size.width}
              onChange={(event) => setSize({ width: event.target.value })}
              aria-invalid={errors.width || errors.total ? true : undefined}
              aria-describedby={describedBy("width")}
              className={cn(control, "mt-1 tabular-nums")}
            />
          </div>
          <div>
            <label htmlFor={`${id}-height`} className="text-xs text-muted-foreground">
              Height
            </label>
            <input
              id={`${id}-height`}
              type="text"
              inputMode={physical ? "decimal" : "numeric"}
              autoComplete="off"
              value={value.size.height}
              onChange={(event) => setSize({ height: event.target.value })}
              aria-invalid={errors.height || errors.total ? true : undefined}
              aria-describedby={describedBy("height")}
              className={cn(control, "mt-1 tabular-nums")}
            />
          </div>
          <div>
            <label htmlFor={`${id}-unit`} className="text-xs text-muted-foreground">
              Unit
            </label>
            <select
              id={`${id}-unit`}
              value={value.size.unit}
              onChange={(event) => changeUnit(event.target.value as SizeUnit)}
              className={cn(control, "mt-1 px-2")}
            >
              {(Object.keys(SIZE_RANGES) as SizeUnit[]).map((unit) => (
                <option key={unit} value={unit}>
                  {unitLabels[unit]}
                </option>
              ))}
            </select>
          </div>
        </div>
        {errors.width ? (
          <p id={`${id}-width-error`} className="mt-1.5 text-xs font-medium text-destructive">
            {errors.width}
          </p>
        ) : null}
        {errors.height ? (
          <p id={`${id}-height-error`} className="mt-1.5 text-xs font-medium text-destructive">
            {errors.height}
          </p>
        ) : null}
        {errors.total ? (
          <p id={`${id}-total`} className="mt-1.5 text-xs font-medium text-destructive">
            {errors.total}
          </p>
        ) : null}

        {physical ? (
          <div className="mt-3">
            <label htmlFor={`${id}-dpi`} className="block text-xs text-muted-foreground">
              Print resolution (dpi)
            </label>
            <input
              id={`${id}-dpi`}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={value.size.dpi}
              onChange={(event) => setSize({ dpi: event.target.value })}
              aria-invalid={errors.dpi ? true : undefined}
              aria-describedby={`${id}-dpi-hint${errors.dpi ? ` ${id}-dpi-error` : ""}`}
              className={cn(control, "mt-1 max-w-32 tabular-nums")}
            />
            {errors.dpi ? (
              <p id={`${id}-dpi-error`} className="mt-1.5 text-xs font-medium text-destructive">
                {errors.dpi}
              </p>
            ) : null}
            <p id={`${id}-dpi-hint`} className="mt-1.5 text-xs text-muted-foreground">
              300 dpi suits most photo printing. It&apos;s saved in the file so it prints at the
              right size.
            </p>
          </div>
        ) : null}
        <p
          id={`${id}-pixels`}
          className="mt-3 rounded-lg bg-surface px-3 py-2 text-sm text-muted-foreground"
          aria-live="polite"
        >
          {check.ok ? (
            <>
              Output:{" "}
              <span className="font-medium text-foreground tabular-nums">
                {check.size.widthPx} × {check.size.heightPx} px
              </span>
              {check.size.dpi ? ` at ${check.size.dpi} dpi` : ""}
            </>
          ) : (
            "Enter a valid size to continue."
          )}
        </p>
      </fieldset>

      <fieldset disabled={disabled}>
        <legend className={label}>Background colour</legend>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {backgroundSwatches.map((swatch) => (
            <label
              key={swatch.value}
              className="flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:ring-3 has-focus-visible:ring-ring/40"
            >
              <input
                type="radio"
                name={`${id}-background`}
                value={swatch.value}
                checked={value.background === swatch.value}
                onChange={() => onChange({ ...value, background: swatch.value })}
                className="sr-only"
              />
              <span
                className="size-4 rounded-full ring-1 ring-border"
                style={{ backgroundColor: swatch.value }}
                aria-hidden="true"
              />
              {swatch.label}
            </label>
          ))}
          <label
            className="flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/40 data-checked:border-primary data-checked:bg-primary-soft"
            data-checked={!isSwatch || undefined}
          >
            <input
              type="color"
              value={value.background}
              onChange={(event) => onChange({ ...value, background: event.target.value })}
              className="size-5 cursor-pointer rounded border-0 bg-transparent p-0"
              aria-label="Custom background colour"
            />
            Custom
          </label>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Fills any space where the frame goes past your photo, and transparent areas. It
          doesn&apos;t replace the background behind you, so take the photo against a plain wall.
        </p>
      </fieldset>

      <fieldset disabled={disabled}>
        <legend className={label}>File format</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(
            [
              ["image/jpeg", "JPEG", "Smaller file, best for most uses"],
              ["image/png", "PNG", "Lossless, larger file"],
            ] as const
          ).map(([format, title, text]) => (
            <label
              key={format}
              className="flex cursor-pointer items-start gap-2 rounded-xl border p-2.5 has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:ring-3 has-focus-visible:ring-ring/40"
            >
              <input
                type="radio"
                name={`${id}-format`}
                value={format}
                checked={value.format === format}
                onChange={() => onChange({ ...value, format })}
                className="mt-0.5 size-4 accent-primary"
              />
              <span>
                <span className="block text-sm font-medium text-foreground">{title}</span>
                <span className="block text-xs text-muted-foreground">{text}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
