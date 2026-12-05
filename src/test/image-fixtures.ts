import { deflateSync } from "node:zlib";

/*
 * Tiny, valid image files built byte by byte for unit tests (Node only).
 */

function u16(value: number): number[] {
  return [(value >> 8) & 0xff, value & 0xff];
}

function u32(value: number): number[] {
  return [(value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff];
}

/** A JPEG header (SOI, optional EXIF orientation, frame header) and EOI. Not decodable pixels. */
export function makeJpeg({
  width,
  height,
  orientation,
  components = 3,
  sof = 0xc0,
  littleEndian = false,
}: {
  width: number;
  height: number;
  orientation?: number;
  components?: number;
  sof?: number;
  littleEndian?: boolean;
}): Uint8Array {
  const bytes: number[] = [0xff, 0xd8];
  // A JFIF APP0 segment first, as real cameras write.
  bytes.push(0xff, 0xe0, ...u16(16), 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0);
  if (orientation !== undefined) {
    const le = (value: number, size: 2 | 4) =>
      size === 2 ? [value & 0xff, value >> 8] : [value & 0xff, (value >> 8) & 0xff, 0, 0];
    const be = (value: number, size: 2 | 4) => (size === 2 ? u16(value) : u32(value));
    const w = littleEndian ? le : be;
    const tiff = [
      ...(littleEndian ? [0x49, 0x49] : [0x4d, 0x4d]),
      ...w(42, 2),
      ...w(8, 4),
      ...w(2, 2), // two entries
      ...w(0x010f, 2),
      ...w(2, 2),
      ...w(1, 4),
      ...w(0, 4), // Make (ignored)
      ...w(0x0112, 2),
      ...w(3, 2),
      ...w(1, 4),
      ...w(orientation, 2),
      0,
      0,
      ...w(0, 4),
    ];
    const payload = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
    bytes.push(0xff, 0xe1, ...u16(payload.length + 2), ...payload);
  }
  const frame = [8, ...u16(height), ...u16(width), components];
  for (let c = 0; c < components; c += 1) frame.push(c + 1, 0x11, 0);
  bytes.push(0xff, sof, ...u16(frame.length + 2), ...frame);
  bytes.push(0xff, 0xd9);
  return new Uint8Array(bytes);
}

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let k = 0; k < 8; k += 1) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): number[] {
  const typed = new Uint8Array([...type].map((c) => c.charCodeAt(0)).concat([...data]));
  return [...u32(data.length), ...typed, ...u32(crc32(typed))];
}

/** A real, decodable RGB or RGBA PNG filled with one colour. */
export function makePng(
  width: number,
  height: number,
  rgba: [number, number, number, number?] = [255, 0, 0],
): Uint8Array {
  const alpha = rgba[3] !== undefined;
  const channels = alpha ? 4 : 3;
  const raw = new Uint8Array(height * (1 + width * channels));
  for (let y = 0; y < height; y += 1) {
    const row = y * (1 + width * channels);
    for (let x = 0; x < width; x += 1) {
      for (let c = 0; c < channels; c += 1) raw[row + 1 + x * channels + c] = rgba[c] ?? 0;
    }
  }
  const header = new Uint8Array([...u32(width), ...u32(height), 8, alpha ? 6 : 2, 0, 0, 0]);
  return new Uint8Array([
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
    ...chunk("IHDR", header),
    ...chunk("IDAT", new Uint8Array(deflateSync(raw))),
    ...chunk("IEND", new Uint8Array()),
  ]);
}

function riff(chunks: number[]): Uint8Array {
  const body = [0x57, 0x45, 0x42, 0x50, ...chunks];
  const size = body.length;
  return new Uint8Array([
    0x52,
    0x49,
    0x46,
    0x46,
    size & 0xff,
    (size >> 8) & 0xff,
    (size >> 16) & 0xff,
    (size >>> 24) & 0xff,
    ...body,
  ]);
}

function webpChunk(name: string, data: number[]): number[] {
  const size = data.length;
  return [
    ...[...name].map((c) => c.charCodeAt(0)),
    size & 0xff,
    (size >> 8) & 0xff,
    (size >> 16) & 0xff,
    0,
    ...data,
    ...(size % 2 ? [0] : []),
  ];
}

/** WebP headers for each variant (no real image data). */
export function makeWebp(
  kind: "lossy" | "lossless" | "extended",
  width: number,
  height: number,
  alpha = false,
): Uint8Array {
  if (kind === "lossy") {
    return riff(
      webpChunk("VP8 ", [
        0,
        0,
        0,
        0x9d,
        0x01,
        0x2a,
        width & 0xff,
        width >> 8,
        height & 0xff,
        height >> 8,
        0,
        0,
      ]),
    );
  }
  if (kind === "lossless") {
    const bits = (width - 1) | ((height - 1) << 14) | ((alpha ? 1 : 0) << 28);
    return riff(
      webpChunk("VP8L", [
        0x2f,
        bits & 0xff,
        (bits >> 8) & 0xff,
        (bits >> 16) & 0xff,
        (bits >>> 24) & 0xff,
      ]),
    );
  }
  const w = width - 1;
  const h = height - 1;
  return riff([
    ...webpChunk("VP8X", [
      alpha ? 0x10 : 0,
      0,
      0,
      0,
      w & 0xff,
      (w >> 8) & 0xff,
      w >> 16,
      h & 0xff,
      (h >> 8) & 0xff,
      h >> 16,
    ]),
    ...webpChunk("VP8 ", [
      0,
      0,
      0,
      0x9d,
      0x01,
      0x2a,
      width & 0xff,
      width >> 8,
      height & 0xff,
      height >> 8,
    ]),
  ]);
}
