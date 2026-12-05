import { type OutputMimeType } from "@/lib/image/compress-core";

/**
 * Facts the Image Converter needs about a file before converting it, read
 * from its bytes (not its name or reported type): the real format, whether
 * it is animated (only the first frame can be converted) and whether it may
 * contain transparency (which JPEG can't store).
 */

export type SourceFormat = "jpeg" | "png" | "webp" | "gif" | "bmp" | "avif";

export const sourceFormatLabels: Record<SourceFormat, string> = {
  jpeg: "JPG",
  png: "PNG",
  webp: "WebP",
  gif: "GIF",
  bmp: "BMP",
  avif: "AVIF",
};

/** The output type with the same format, if the format can be written. */
export const sameOutputType: Partial<Record<SourceFormat, OutputMimeType>> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export interface SourceInfo {
  format: SourceFormat;
  /** More than one frame: only the first is converted. */
  animated: boolean;
  /** The file may have transparent areas. False means it certainly has none. */
  mayBeTransparent: boolean;
}

/** Up to 30 files, 300 MB in total, per conversion. */
export const MAX_CONVERT_FILES = 30;
export const MAX_CONVERT_TOTAL_BYTES = 300 * 1024 * 1024;
/**
 * Bytes to read before inspecting a file. Enough for the headers of every
 * format except GIF, whose frames are spread through the whole file.
 */
export const INSPECT_BYTES = 256 * 1024;

const ascii = (bytes: Uint8Array, start: number, length: number) =>
  String.fromCharCode(...bytes.subarray(start, start + length));

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** The format from the file signature, or null if it isn't a supported image. */
export function sniffFormat(bytes: Uint8Array): SourceFormat | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpeg";
  }
  if (bytes.length >= 8 && PNG_SIGNATURE.every((value, i) => bytes[i] === value)) return "png";
  if (bytes.length >= 16 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") {
    return "webp";
  }
  if (bytes.length >= 6 && /^GIF8[79]a$/.test(ascii(bytes, 0, 6))) return "gif";
  if (bytes.length >= 30 && ascii(bytes, 0, 2) === "BM") return "bmp";
  if (bytes.length >= 12 && ascii(bytes, 4, 4) === "ftyp") {
    const brands = ftypBrands(bytes);
    if (brands.includes("avif") || brands.includes("avis")) return "avif";
  }
  return null;
}

/** Whether the format must be read in full to be inspected (GIF). */
export function needsWholeFile(start: Uint8Array): boolean {
  return sniffFormat(start) === "gif";
}

/**
 * Inspects a file's bytes. Pass at least INSPECT_BYTES (or the whole file if
 * smaller), and the whole file for GIF. Returns null if it isn't a supported image.
 */
export function inspectImage(bytes: Uint8Array): SourceInfo | null {
  const format = sniffFormat(bytes);
  if (!format) return null;
  try {
    switch (format) {
      case "jpeg":
        return { format, animated: false, mayBeTransparent: false };
      case "png":
        return { format, ...inspectPng(bytes) };
      case "webp":
        return { format, ...inspectWebp(bytes) };
      case "gif":
        return { format, ...inspectGif(bytes) };
      case "bmp":
        return { format, animated: false, mayBeTransparent: bmpBitCount(bytes) === 32 };
      case "avif":
        return { format, ...inspectAvif(bytes) };
    }
  } catch {
    // Truncated: be cautious and assume transparency is possible.
    return { format, animated: false, mayBeTransparent: format !== "jpeg" };
  }
}

function inspectPng(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // IHDR is always first; colour types 4 and 6 have an alpha channel.
  const colourType = bytes[25];
  let mayBeTransparent = colourType === 4 || colourType === 6;
  let animated = false;
  let pos = 8;
  while (pos + 8 <= bytes.length) {
    const length = view.getUint32(pos);
    const type = ascii(bytes, pos + 4, 4);
    if (type === "IDAT" || type === "IEND") break;
    if (type === "tRNS") mayBeTransparent = true;
    // An animated PNG (APNG) has acTL before the image data.
    if (type === "acTL" && pos + 12 <= bytes.length && view.getUint32(pos + 8) > 1) {
      animated = true;
    }
    pos += 12 + length;
  }
  return { animated, mayBeTransparent };
}

function inspectWebp(bytes: Uint8Array) {
  const chunk = ascii(bytes, 12, 4);
  if (chunk === "VP8X" && bytes.length > 20) {
    const flags = bytes[20]!;
    return { animated: (flags & 0x02) !== 0, mayBeTransparent: (flags & 0x10) !== 0 };
  }
  if (chunk === "VP8L" && bytes.length >= 25 && bytes[20] === 0x2f) {
    // 14 bits width − 1, 14 bits height − 1, then the alpha_is_used bit.
    const bits = (bytes[21]! | (bytes[22]! << 8) | (bytes[23]! << 16) | (bytes[24]! << 24)) >>> 0;
    return { animated: false, mayBeTransparent: ((bits >>> 28) & 1) === 1 };
  }
  return { animated: false, mayBeTransparent: false };
}

/** Walks the GIF blocks, counting frames and looking for a transparent colour. */
function inspectGif(bytes: Uint8Array) {
  const at = (index: number) => {
    const value = bytes[index];
    if (value === undefined) throw new RangeError("truncated");
    return value;
  };
  const skipSubBlocks = (start: number) => {
    let pos = start;
    for (let size = at(pos); size !== 0; size = at(pos)) pos += size + 1;
    return pos + 1;
  };
  const colourTableSize = (packed: number) => (packed & 0x80 ? 3 * 2 ** ((packed & 0x07) + 1) : 0);

  let pos = 13 + colourTableSize(at(10));
  let frames = 0;
  let mayBeTransparent = false;
  while (pos < bytes.length) {
    const block = at(pos);
    if (block === 0x3b) break; // trailer
    if (block === 0x21) {
      const label = at(pos + 1);
      // Graphic Control Extension: bit 0 of its packed byte is the transparency flag.
      if (label === 0xf9 && at(pos + 2) === 4 && at(pos + 3) & 0x01) mayBeTransparent = true;
      pos = skipSubBlocks(pos + 2);
    } else if (block === 0x2c) {
      frames += 1;
      if (frames > 1 && mayBeTransparent) break; // nothing more to learn
      pos = skipSubBlocks(pos + 10 + colourTableSize(at(pos + 9)) + 1);
    } else {
      break; // unknown data: stop, keep what we found
    }
  }
  return { animated: frames > 1, mayBeTransparent };
}

function bmpBitCount(bytes: Uint8Array): number {
  return bytes[28]! | (bytes[29]! << 8);
}

function ftypBrands(bytes: Uint8Array): string[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const size = Math.min(view.getUint32(0), bytes.length);
  const brands = [ascii(bytes, 8, 4)];
  for (let pos = 16; pos + 4 <= size; pos += 4) brands.push(ascii(bytes, pos, 4));
  return brands;
}

function inspectAvif(bytes: Uint8Array) {
  const animated = ftypBrands(bytes).includes("avis");
  // An alpha plane is an auxiliary image whose auxC property names one of these URNs
  // (the first is the AVIF standard; some encoders, such as Apple's, write the second).
  const text = ascii(bytes, 0, Math.min(bytes.length, INSPECT_BYTES));
  const mayBeTransparent = ALPHA_URNS.some((urn) => text.includes(urn));
  return { animated, mayBeTransparent };
}

const ALPHA_URNS = ["urn:mpeg:mpegB:cicp:systems:auxiliary:alpha", "urn:mpeg:hevc:2015:auxid:1"];

/**
 * The converted file's name: the original name with the new extension. Names
 * already in `taken` get a number, so files in a ZIP never overwrite each
 * other ("photo.jpg", "photo (2).jpg"). The returned name is added to `taken`.
 */
export function convertedFileName(original: string, extension: string, taken: Set<string>) {
  const dot = original.lastIndexOf(".");
  const base = (dot > 0 ? original.slice(0, dot) : original).trim() || "image";
  let name = `${base}.${extension}`;
  for (let n = 2; taken.has(name.toLowerCase()); n += 1) name = `${base} (${n}).${extension}`;
  taken.add(name.toLowerCase());
  return name;
}
