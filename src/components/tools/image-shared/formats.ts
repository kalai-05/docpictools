import { type OutputMimeType } from "@/lib/image/compress-core";

export type OutputChoice = "original" | OutputMimeType;

export const formatLabels: Record<OutputMimeType, string> = {
  "image/jpeg": "JPEG",
  "image/png": "PNG",
  "image/webp": "WebP",
};

export const formatExtensions: Record<OutputMimeType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const extensionTypes: Record<string, OutputMimeType> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

/**
 * The file's image type. Some systems leave File.type empty, so fall back to
 * the extension. Returns null for anything that isn't JPEG, PNG or WebP.
 */
export function inferImageType(file: File): OutputMimeType | null {
  if (file.type in formatLabels) return file.type as OutputMimeType;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return extensionTypes[extension] ?? null;
}

export function resolveOutputType(choice: OutputChoice, input: OutputMimeType): OutputMimeType {
  return choice === "original" ? input : choice;
}
