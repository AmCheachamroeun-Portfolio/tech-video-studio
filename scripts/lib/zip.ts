import { deflateRawSync, inflateRawSync } from "node:zlib";
import { unsafePathReason } from "../../src/lib/narration/validate";

/**
 * Minimal, defensive ZIP reader and writer built on node:zlib (no dependency). It exists so a
 * narration package can arrive as one .zip file without trusting the archive:
 *  - every entry name must be a safe relative path (no "..", no absolute path, no backslashes)
 *  - symbolic links, encrypted entries, ZIP64 and unknown compression methods are refused
 *  - entry count, per-file size and total size are capped BEFORE anything is inflated
 *  - inflating stops at the declared size, and the real size and CRC-32 must match
 * It never touches the file system: it returns the files in memory.
 */

export class ZipError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "ZipError";
    this.code = code;
  }
}

export type ZipLimits = {
  maxEntries: number;
  maxFileBytes: number;
  maxTotalBytes: number;
};

export const DEFAULT_ZIP_LIMITS: ZipLimits = {
  maxEntries: 500,
  maxFileBytes: 1024 ** 3,
  maxTotalBytes: 2 * 1024 ** 3,
};

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

export const crc32 = (data: Uint8Array): number => {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
};

const SIG_EOCD = 0x06054b50;
const SIG_CENTRAL = 0x02014b50;
const SIG_LOCAL = 0x04034b50;

/** Reads a ZIP held in memory. Throws ZipError with a stable code on anything suspicious. */
export const readZip = (buffer: Uint8Array, limits: ZipLimits = DEFAULT_ZIP_LIMITS): Map<string, Uint8Array> => {
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  if (buffer.length < 22) {
    throw new ZipError("malformed-zip", "The file is too small to be a ZIP archive.");
  }
  // End of central directory: the last 22 bytes, or up to 64 KiB earlier when there is a comment.
  let eocd = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 22 - 65535); i--) {
    if (view.getUint32(i, true) === SIG_EOCD) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) {
    throw new ZipError("malformed-zip", "No end-of-archive record found: the file is not a ZIP archive or is truncated.");
  }
  const entryCount = view.getUint16(eocd + 10, true);
  const cdSize = view.getUint32(eocd + 12, true);
  const cdOffset = view.getUint32(eocd + 16, true);
  if (entryCount === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
    throw new ZipError("zip64-unsupported", "ZIP64 archives are not supported. Create the package ZIP without ZIP64.");
  }
  if (entryCount > limits.maxEntries) {
    throw new ZipError("too-many-entries", `The archive has ${entryCount} entries; the limit is ${limits.maxEntries}.`);
  }
  if (cdOffset + cdSize > eocd) {
    throw new ZipError("malformed-zip", "The central directory points outside the archive.");
  }

  const files = new Map<string, Uint8Array>();
  const lowerNames = new Set<string>();
  let total = 0;
  let pos = cdOffset;
  for (let n = 0; n < entryCount; n++) {
    if (pos + 46 > buffer.length || view.getUint32(pos, true) !== SIG_CENTRAL) {
      throw new ZipError("malformed-zip", `Central directory entry ${n + 1} is damaged.`);
    }
    const flags = view.getUint16(pos + 8, true);
    const method = view.getUint16(pos + 10, true);
    const crc = view.getUint32(pos + 16, true);
    const compSize = view.getUint32(pos + 20, true);
    const size = view.getUint32(pos + 24, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const externalAttr = view.getUint32(pos + 38, true);
    const localOffset = view.getUint32(pos + 42, true);
    if (pos + 46 + nameLen > buffer.length) {
      throw new ZipError("malformed-zip", `Central directory entry ${n + 1} is damaged.`);
    }
    const rawName = buffer.subarray(pos + 46, pos + 46 + nameLen);
    const name = Buffer.from(rawName).toString((flags & 0x800) !== 0 ? "utf8" : "latin1");
    pos += 46 + nameLen + extraLen + commentLen;

    if (name.endsWith("/")) {
      const dirReason = unsafePathReason(name.slice(0, -1));
      if (dirReason) {
        throw new ZipError("unsafe-path", `Directory entry "${name}" ${dirReason}.`);
      }
      continue;
    }
    const reason = unsafePathReason(name);
    if (reason) {
      throw new ZipError("unsafe-path", `Entry "${name}" ${reason}.`);
    }
    const mode = externalAttr >>> 16;
    if ((mode & 0o170000) === 0o120000) {
      throw new ZipError("symlink-entry", `Entry "${name}" is a symbolic link, which is not allowed.`);
    }
    if ((flags & 1) !== 0) {
      throw new ZipError("encrypted-entry", `Entry "${name}" is encrypted.`);
    }
    if (method !== 0 && method !== 8) {
      throw new ZipError("unsupported-compression", `Entry "${name}" uses compression method ${method}; only stored and deflate are supported.`);
    }
    if (size === 0xffffffff || compSize === 0xffffffff) {
      throw new ZipError("zip64-unsupported", `Entry "${name}" needs ZIP64, which is not supported.`);
    }
    if (size > limits.maxFileBytes) {
      throw new ZipError("file-too-large", `Entry "${name}" would extract to ${size} bytes; the limit per file is ${limits.maxFileBytes}.`);
    }
    total += size;
    if (total > limits.maxTotalBytes) {
      throw new ZipError("archive-too-large", `The archive would extract to more than ${limits.maxTotalBytes} bytes.`);
    }
    const lower = name.toLowerCase();
    if (lowerNames.has(lower)) {
      throw new ZipError("duplicate-entry", `Entry "${name}" appears more than once.`);
    }
    lowerNames.add(lower);

    // Local header: must exist, agree on the name, and the data must lie inside the archive.
    if (localOffset + 30 > buffer.length || view.getUint32(localOffset, true) !== SIG_LOCAL) {
      throw new ZipError("malformed-zip", `The data of "${name}" is missing.`);
    }
    const localNameLen = view.getUint16(localOffset + 26, true);
    const localExtraLen = view.getUint16(localOffset + 28, true);
    const localName = Buffer.from(buffer.subarray(localOffset + 30, localOffset + 30 + localNameLen)).toString((flags & 0x800) !== 0 ? "utf8" : "latin1");
    if (localName !== name) {
      throw new ZipError("malformed-zip", `The local header of "${name}" names a different file ("${localName}").`);
    }
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    if (dataStart + compSize > cdOffset) {
      throw new ZipError("malformed-zip", `The data of "${name}" runs past the end of the archive.`);
    }
    const stored = buffer.subarray(dataStart, dataStart + compSize);
    let data: Uint8Array;
    if (method === 0) {
      if (compSize !== size) {
        throw new ZipError("malformed-zip", `Stored entry "${name}" has inconsistent sizes.`);
      }
      data = stored;
    } else {
      try {
        // Inflating stops at the declared size + 1: a lying header cannot expand without bound.
        data = inflateRawSync(stored, { maxOutputLength: size + 1 });
      } catch {
        throw new ZipError("malformed-zip", `Entry "${name}" is corrupt or expands beyond its declared size.`);
      }
      if (data.length !== size) {
        throw new ZipError("malformed-zip", `Entry "${name}" inflated to ${data.length} bytes, but the archive says ${size}.`);
      }
    }
    if (crc32(data) !== crc) {
      throw new ZipError("crc-mismatch", `Entry "${name}" failed its CRC-32 check; the archive is corrupt.`);
    }
    files.set(name, new Uint8Array(data));
  }
  return files;
};

/* ───────────── writer (fixture generator and tests) ───────────── */

export type ZipEntryInput = {
  name: string;
  data: Uint8Array;
  method?: "store" | "deflate";
  /** Test hooks that deliberately create damaged or hostile archives. */
  hack?: { localName?: string; declaredSize?: number; crc?: number; flags?: number; externalAttr?: number; methodCode?: number };
};

export const writeZip = (entries: ZipEntryInput[]): Buffer => {
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name, "utf8");
    const localName = Buffer.from(entry.hack?.localName ?? entry.name, "utf8");
    const deflate = (entry.method ?? "deflate") === "deflate";
    const payload = deflate ? deflateRawSync(entry.data) : Buffer.from(entry.data);
    const methodCode = entry.hack?.methodCode ?? (deflate ? 8 : 0);
    const flags = (entry.hack?.flags ?? 0) | 0x800;
    const crc = entry.hack?.crc ?? crc32(entry.data);
    const size = entry.hack?.declaredSize ?? entry.data.length;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(SIG_LOCAL, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(flags, 6);
    local.writeUInt16LE(methodCode, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(payload.length, 18);
    local.writeUInt32LE(size, 22);
    local.writeUInt16LE(localName.length, 26);
    parts.push(local, localName, payload);

    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(SIG_CENTRAL, 0);
    cd.writeUInt16LE(0x031e, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(flags, 8);
    cd.writeUInt16LE(methodCode, 10);
    cd.writeUInt32LE(crc, 16);
    cd.writeUInt32LE(payload.length, 20);
    cd.writeUInt32LE(size, 24);
    cd.writeUInt16LE(name.length, 28);
    cd.writeUInt32LE(entry.hack?.externalAttr ?? (0o100644 << 16) >>> 0, 38);
    cd.writeUInt32LE(offset, 42);
    central.push(cd, name);
    offset += 30 + localName.length + payload.length;
  }
  const cdBuffer = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(SIG_EOCD, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cdBuffer.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, cdBuffer, end]);
};
