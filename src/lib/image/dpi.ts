import { crc32 } from "@/lib/files/zip";

/**
 * Writes the print resolution into a JPEG or PNG made by a canvas, so that
 * printing software sizes it correctly (e.g. 413 × 531 px at 300 dpi prints at
 * 35 × 45 mm). Canvas output normally says 72 dpi or nothing at all.
 */
export function withDpi(
  bytes: Uint8Array,
  type: "image/jpeg" | "image/png",
  dpi: number,
): Uint8Array {
  return type === "image/jpeg" ? jpegWithDpi(bytes, dpi) : pngWithDpi(bytes, dpi);
}

const isJfif = (bytes: Uint8Array) =>
  bytes[2] === 0xff &&
  bytes[3] === 0xe0 &&
  String.fromCharCode(...bytes.subarray(6, 11)) === "JFIF\0";

function jpegWithDpi(bytes: Uint8Array, dpi: number): Uint8Array {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error("Not a JPEG");
  const value = Math.round(dpi);
  if (isJfif(bytes)) {
    const out = bytes.slice();
    out[13] = 1; // density units: dots per inch
    out[14] = value >> 8;
    out[15] = value & 0xff;
    out[16] = value >> 8;
    out[17] = value & 0xff;
    return out;
  }
  // No JFIF header: insert one straight after the start-of-image marker.
  const app0 = new Uint8Array([
    0xff,
    0xe0,
    0x00,
    0x10,
    0x4a,
    0x46,
    0x49,
    0x46,
    0x00,
    0x01,
    0x02,
    0x01,
    value >> 8,
    value & 0xff,
    value >> 8,
    value & 0xff,
    0x00,
    0x00,
  ]);
  const out = new Uint8Array(bytes.length + app0.length);
  out.set(bytes.subarray(0, 2), 0);
  out.set(app0, 2);
  out.set(bytes.subarray(2), 2 + app0.length);
  return out;
}

function pngWithDpi(bytes: Uint8Array, dpi: number): Uint8Array {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!signature.every((value, index) => bytes[index] === value)) throw new Error("Not a PNG");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const ppm = Math.round(dpi / 0.0254); // pixels per metre

  // Walk the chunks: drop any existing pHYs, insert ours after IHDR.
  const parts: Uint8Array[] = [bytes.subarray(0, 8)];
  let pos = 8;
  while (pos + 8 <= bytes.length) {
    const length = view.getUint32(pos);
    const type = String.fromCharCode(...bytes.subarray(pos + 4, pos + 8));
    const end = pos + 12 + length;
    if (type !== "pHYs") parts.push(bytes.subarray(pos, end));
    if (type === "IHDR") parts.push(physChunk(ppm));
    pos = end;
  }
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function physChunk(ppm: number): Uint8Array {
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  view.setUint32(8, ppm);
  view.setUint32(12, ppm);
  chunk[16] = 1; // unit: metre
  view.setUint32(17, crc32(chunk.subarray(4, 17)));
  return chunk;
}

/** Reads the resolution back (for tests and checks): dpi, or null if not set. */
export function readDpi(bytes: Uint8Array): number | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    if (!isJfif(bytes) || bytes[13] !== 1) return null;
    return (bytes[14]! << 8) | bytes[15]!;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 8;
  while (pos + 8 <= bytes.length) {
    const length = view.getUint32(pos);
    const type = String.fromCharCode(...bytes.subarray(pos + 4, pos + 8));
    if (type === "pHYs" && bytes[pos + 16] === 1)
      return Math.round(view.getUint32(pos + 8) * 0.0254);
    pos += 12 + length;
  }
  return null;
}
