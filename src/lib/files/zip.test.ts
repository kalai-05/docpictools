import { describe, expect, it } from "vitest";

import { crc32, createZip } from "@/lib/files/zip";

/** Reads a stored (uncompressed) ZIP via its central directory. */
function readZip(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = bytes.length - 22;
  expect(view.getUint32(end, true)).toBe(0x06054b50);
  const count = view.getUint16(end + 10, true);
  let pos = view.getUint32(end + 16, true);
  const entries = [];
  for (let index = 0; index < count; index += 1) {
    expect(view.getUint32(pos, true)).toBe(0x02014b50);
    const crc = view.getUint32(pos + 16, true);
    const size = view.getUint32(pos + 20, true);
    const nameLength = view.getUint16(pos + 28, true);
    const offset = view.getUint32(pos + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(pos + 46, pos + 46 + nameLength));
    expect(view.getUint32(offset, true)).toBe(0x04034b50);
    const dataStart = offset + 30 + view.getUint16(offset + 26, true);
    const data = bytes.subarray(dataStart, dataStart + size);
    entries.push({ name, data, crcOk: crc32(data) === crc });
    pos += 46 + nameLength;
  }
  return entries;
}

describe("zip", () => {
  it("computes the standard CRC-32", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  it("stores files that can be read back with correct names, data and checksums", async () => {
    const files = [
      { name: "page-1.pdf", data: new TextEncoder().encode("%PDF-1.7 first") },
      { name: "ரசீது-2.pdf", data: new Uint8Array([0, 255, 1, 2, 3]) },
      { name: "empty.txt", data: new Uint8Array() },
    ];
    const zip = createZip(files);
    expect(zip.type).toBe("application/zip");
    const entries = readZip(new Uint8Array(await zip.arrayBuffer()));
    expect(entries.map((entry) => entry.name)).toEqual(files.map((file) => file.name));
    entries.forEach((entry, index) => {
      expect([...entry.data]).toEqual([...files[index]!.data]);
      expect(entry.crcOk).toBe(true);
    });
  });
});
