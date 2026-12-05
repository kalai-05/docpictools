import { type SizeUnit } from "@/lib/image/photo-size";

export interface PhotoPreset {
  id: string;
  label: string;
  unit: SizeUnit;
  width: string;
  height: string;
}

export interface PhotoPresetGroup {
  label: string;
  presets: readonly PhotoPreset[];
}

/**
 * Common photo sizes, named by their dimensions only. Many sizes are used by
 * several countries and documents, and official rules also cover head size,
 * background, lighting and more, so no preset claims to meet any country's
 * requirements.
 */
export const photoPresetGroups: readonly PhotoPresetGroup[] = [
  {
    label: "Print sizes",
    presets: [
      { id: "35x45mm", label: "35 × 45 mm", unit: "mm", width: "35", height: "45" },
      { id: "2x2in", label: "2 × 2 in (51 × 51 mm)", unit: "in", width: "2", height: "2" },
      { id: "33x48mm", label: "33 × 48 mm", unit: "mm", width: "33", height: "48" },
      { id: "35x35mm", label: "35 × 35 mm", unit: "mm", width: "35", height: "35" },
      { id: "40x50mm", label: "40 × 50 mm", unit: "mm", width: "40", height: "50" },
      { id: "30x40mm", label: "30 × 40 mm", unit: "mm", width: "30", height: "40" },
      { id: "25x35mm", label: "25 × 35 mm", unit: "mm", width: "25", height: "35" },
      { id: "50x70mm", label: "50 × 70 mm", unit: "mm", width: "50", height: "70" },
    ],
  },
  {
    label: "Digital sizes (pixels)",
    presets: [
      { id: "600x600px", label: "600 × 600 px, square", unit: "px", width: "600", height: "600" },
      {
        id: "413x531px",
        label: "413 × 531 px (35 × 45 mm at 300 dpi)",
        unit: "px",
        width: "413",
        height: "531",
      },
      {
        id: "1200x1600px",
        label: "1200 × 1600 px, 3:4",
        unit: "px",
        width: "1200",
        height: "1600",
      },
    ],
  },
];

export function findPhotoPreset(id: string): PhotoPreset | undefined {
  for (const group of photoPresetGroups) {
    const preset = group.presets.find((candidate) => candidate.id === id);
    if (preset) return preset;
  }
  return undefined;
}

/** Background colours suited to ID photos, plus a custom choice. */
export const backgroundSwatches: readonly { value: string; label: string }[] = [
  { value: "#ffffff", label: "White" },
  { value: "#f2f2f2", label: "Off-white" },
  { value: "#d9d9d9", label: "Light grey" },
  { value: "#d6e6f5", label: "Light blue" },
];
