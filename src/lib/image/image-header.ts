/**
 * Reads the basic facts about an image from its first bytes, without decoding
 * it: the real format (from the file's signature, not its name), the stored
 * size, the EXIF orientation and, for WebP, whether it may be transparent.
 *
 * This lets the tools reject files that aren't really images, check the pixel
 * count before decoding, and embed JPEG and PNG files in a PDF unchanged.
 */

export type ImageFormat = "jpeg" | "png" | "webp";

export interface ImageHeader {
  format: ImageFormat;
  /** Width and height as stored in the file, before orientation is applied. */
  width: number;
  height: number;
  /** EXIF orientation, 1 to 8. 1 means "as stored". */
  orientation: number;
  /** JPEG only: colour channels (1 grey, 3 colour, 4 CMYK). */
  components?: number;
  /**
   * JPEG only: true when a PDF can hold the data as it is (baseline or
   * progressive Huffman coding, 8 bits per channel).
   */
  pdfCompatible?: boolean;
  /** WebP only: the file may contain transparency. */
  hasAlpha?: boolean;
  /** WebP only: the file uses lossless compression. */
  lossless?: boolean;
}

export function readImageHeader(bytes: Uint8Array): ImageHeader | null {
  try {
    if (isJpeg(bytes)) return readJpeg(bytes);
    if (isPng(bytes)) return readPng(bytes);
    if (isWebp(bytes)) return readWebp(bytes);
  } catch {
    // Truncated or malformed: reading past the end throws a RangeError.
  }
  return null;
}

/** Display size, with width and height swapped for orientations that rotate 90°. */
export function orientedSize(header: Pick<ImageHeader, "width" | "height" | "orientation">): {
  width: number;
  height: number;
} {
  return swapsAxes(header.orientation)
    ? { width: header.height, height: header.width }
    : { width: header.width, height: header.height };
}

/** EXIF orientations 5 to 8 rotate the image by 90° (some also mirror it). */
export function swapsAxes(orientation: number): boolean {
  return orientation >= 5 && orientation <= 8;
}

const view = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

function isPng(bytes: Uint8Array): boolean {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  return bytes.length > 24 && signature.every((value, index) => bytes[index] === value);
}

function ascii(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + length));
}

function isWebp(bytes: Uint8Array): boolean {
  return bytes.length >= 20 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP";
}

/** Huffman-coded frames: baseline, extended sequential, progressive, lossless. */
const HUFFMAN_SOF = new Set([0xc0, 0xc1, 0xc2]);
/** Every start-of-frame marker (C4 is DHT, C8 is reserved, CC is DAC). */
const ANY_SOF = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
]);

function readJpeg(bytes: Uint8Array): ImageHeader | null {
  const data = view(bytes);
  let orientation = 1;
  let pos = 2;
  while (pos + 4 <= bytes.length) {
    if (bytes[pos] !== 0xff) return null;
    const marker = bytes[pos + 1]!;
    // Fill bytes and markers without a length.
    if (marker === 0xff) {
      pos += 1;
      continue;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      pos += 2;
      continue;
    }
    if (marker === 0xd9 || marker === 0xda) return null; // End or scan data before a frame.
    const length = data.getUint16(pos + 2);
    if (length < 2) return null;
    const segment = pos + 4;

    if (marker === 0xe1 && orientation === 1 && ascii(bytes, segment, 4) === "Exif") {
      orientation = readExifOrientation(bytes, segment + 6, length - 8) ?? 1;
    }
    if (ANY_SOF.has(marker)) {
      if (segment + 6 > bytes.length) return null;
      const precision = bytes[segment]!;
      const height = data.getUint16(segment + 1);
      const width = data.getUint16(segment + 3);
      const components = bytes[segment + 5]!;
      if (width === 0 || height === 0) return null;
      return {
        format: "jpeg",
        width,
        height,
        orientation,
        components,
        pdfCompatible: HUFFMAN_SOF.has(marker) && precision === 8 && [1, 3, 4].includes(components),
      };
    }
    pos = segment + length - 2;
  }
  return null;
}

/** Finds the Orientation tag (0x0112) in the first IFD of a TIFF/EXIF block. */
function readExifOrientation(bytes: Uint8Array, start: number, length: number): number | null {
  if (length < 8 || start + 8 > bytes.length) return null;
  const tiff = new DataView(
    bytes.buffer,
    bytes.byteOffset + start,
    Math.min(length, bytes.length - start),
  );
  const order = tiff.getUint16(0);
  if (order !== 0x4949 && order !== 0x4d4d) return null;
  const little = order === 0x4949;
  if (tiff.getUint16(2, little) !== 42) return null;
  const ifd = tiff.getUint32(4, little);
  const count = tiff.getUint16(ifd, little);
  for (let index = 0; index < count; index += 1) {
    const entry = ifd + 2 + index * 12;
    if (tiff.getUint16(entry, little) === 0x0112) {
      const value = tiff.getUint16(entry + 8, little);
      return value >= 1 && value <= 8 ? value : null;
    }
  }
  return null;
}

function readPng(bytes: Uint8Array): ImageHeader | null {
  if (ascii(bytes, 12, 4) !== "IHDR") return null;
  const data = view(bytes);
  const width = data.getUint32(16);
  const height = data.getUint32(20);
  if (width === 0 || height === 0) return null;
  return { format: "png", width, height, orientation: 1 };
}

function readWebp(bytes: Uint8Array): ImageHeader | null {
  const data = view(bytes);
  const chunk = ascii(bytes, 12, 4);
  // Each variant's header must be complete; missing bytes would read as zero.
  if (chunk === "VP8X") {
    if (bytes.length < 30) return null;
    const flags = bytes[20]!;
    const width = 1 + (bytes[24]! | (bytes[25]! << 8) | (bytes[26]! << 16));
    const height = 1 + (bytes[27]! | (bytes[28]! << 8) | (bytes[29]! << 16));
    return {
      format: "webp",
      width,
      height,
      orientation: 1,
      hasAlpha: (flags & 0x10) !== 0,
      lossless: findChunk(bytes, "VP8L"),
    };
  }
  if (chunk === "VP8L") {
    if (bytes.length < 25 || bytes[20] !== 0x2f) return null;
    const bits = data.getUint32(21, true);
    return {
      format: "webp",
      width: (bits & 0x3fff) + 1,
      height: ((bits >>> 14) & 0x3fff) + 1,
      orientation: 1,
      hasAlpha: ((bits >>> 28) & 1) === 1,
      lossless: true,
    };
  }
  if (chunk === "VP8 ") {
    // Frame tag (3 bytes), then the start code 9D 01 2A.
    if (bytes.length < 30 || bytes[23] !== 0x9d || bytes[24] !== 0x01 || bytes[25] !== 0x2a)
      return null;
    const width = data.getUint16(26, true) & 0x3fff;
    const height = data.getUint16(28, true) & 0x3fff;
    if (width === 0 || height === 0) return null;
    return {
      format: "webp",
      width,
      height,
      orientation: 1,
      hasAlpha: false,
      lossless: false,
    };
  }
  return null;
}

function findChunk(bytes: Uint8Array, name: string): boolean {
  let pos = 12;
  const data = view(bytes);
  while (pos + 8 <= bytes.length) {
    if (ascii(bytes, pos, 4) === name) return true;
    const size = data.getUint32(pos + 4, true);
    pos += 8 + size + (size % 2);
  }
  return false;
}
