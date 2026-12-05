export type ResizePreset =
  | { id: string; label: string; kind: "scale"; scale: number }
  | { id: string; label: string; kind: "width"; width: number }
  | { id: string; label: string; kind: "exact"; width: number; height: number };

export interface PresetGroup {
  label: string;
  presets: readonly ResizePreset[];
}

/**
 * Common sizes. "exact" presets switch aspect ratio off and crop to fill, so
 * the result has exactly that size. Social media sizes are typical
 * recommendations and can change; the FAQ says so.
 */
export const presetGroups: readonly PresetGroup[] = [
  {
    label: "Scale",
    presets: [
      { id: "scale-25", label: "25% of original", kind: "scale", scale: 0.25 },
      { id: "scale-50", label: "50% of original", kind: "scale", scale: 0.5 },
      { id: "scale-75", label: "75% of original", kind: "scale", scale: 0.75 },
    ],
  },
  {
    label: "Web and email",
    presets: [
      { id: "width-800", label: "800 px wide (email)", kind: "width", width: 800 },
      { id: "width-1200", label: "1200 px wide (blog, website)", kind: "width", width: 1200 },
      { id: "hd", label: "HD, 1280 × 720", kind: "exact", width: 1280, height: 720 },
      { id: "full-hd", label: "Full HD, 1920 × 1080", kind: "exact", width: 1920, height: 1080 },
    ],
  },
  {
    label: "Social media",
    presets: [
      { id: "square", label: "Square post, 1080 × 1080", kind: "exact", width: 1080, height: 1080 },
      {
        id: "portrait",
        label: "Portrait post, 1080 × 1350",
        kind: "exact",
        width: 1080,
        height: 1350,
      },
      {
        id: "story",
        label: "Story or reel, 1080 × 1920",
        kind: "exact",
        width: 1080,
        height: 1920,
      },
      { id: "link", label: "Link preview, 1200 × 630", kind: "exact", width: 1200, height: 630 },
      {
        id: "thumbnail",
        label: "Video thumbnail, 1280 × 720",
        kind: "exact",
        width: 1280,
        height: 720,
      },
    ],
  },
];

export function findPreset(id: string): ResizePreset | undefined {
  for (const group of presetGroups) {
    const preset = group.presets.find((candidate) => candidate.id === id);
    if (preset) return preset;
  }
  return undefined;
}
