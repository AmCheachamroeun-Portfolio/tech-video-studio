import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { wavDurationMs } from "../../src/lib/narration/audioProbe";
import type { PackageFiles } from "../../src/lib/narration/package";
import { DEFAULT_ZIP_LIMITS, readZip, ZipError, type ZipLimits } from "./zip";

/** Reads a package folder into memory. Symbolic links, deep trees and huge folders are refused. */
export const readPackageDir = (dir: string, limits: ZipLimits = DEFAULT_ZIP_LIMITS): PackageFiles => {
  const root = resolve(dir);
  const files: PackageFiles = new Map();
  let total = 0;
  const walk = (current: string, depth: number) => {
    if (depth > 3) {
      throw new ZipError("too-deep", `The package folder nests deeper than 3 levels at ${relative(root, current)}.`);
    }
    for (const entry of readdirSync(current)) {
      const full = join(current, entry);
      const stat = lstatSync(full);
      const name = relative(root, full).split(sep).join("/");
      if (stat.isSymbolicLink()) {
        throw new ZipError("symlink-entry", `"${name}" is a symbolic link, which is not allowed in a package.`);
      }
      if (stat.isDirectory()) {
        walk(full, depth + 1);
      } else if (stat.isFile()) {
        if (files.size >= limits.maxEntries) {
          throw new ZipError("too-many-entries", `The package folder has more than ${limits.maxEntries} files.`);
        }
        if (stat.size > limits.maxFileBytes) {
          throw new ZipError("file-too-large", `"${name}" is ${stat.size} bytes; the limit per file is ${limits.maxFileBytes}.`);
        }
        total += stat.size;
        if (total > limits.maxTotalBytes) {
          throw new ZipError("archive-too-large", `The package folder is larger than ${limits.maxTotalBytes} bytes.`);
        }
        files.set(name, new Uint8Array(readFileSync(full)));
      }
    }
  };
  walk(root, 0);
  return files;
};

export const readPackageSource = (path: string, limits: ZipLimits = DEFAULT_ZIP_LIMITS): { files: PackageFiles; kind: "folder" | "zip" } => {
  const stat = lstatSync(path);
  if (stat.isDirectory()) {
    return { files: readPackageDir(path, limits), kind: "folder" };
  }
  if (stat.isFile() && path.toLowerCase().endsWith(".zip")) {
    if (stat.size > limits.maxTotalBytes) {
      throw new ZipError("archive-too-large", `The ZIP file is ${stat.size} bytes; the limit is ${limits.maxTotalBytes}.`);
    }
    return { files: readZip(new Uint8Array(readFileSync(path)), limits), kind: "zip" };
  }
  throw new ZipError("unsupported-source", "The source must be a package folder or a .zip file.");
};

export const sha256Hex = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");

/** WAV from its header (exact); MP3 and anything else through mediabunny. */
export const measureAudioMsNode = async (name: string, bytes: Uint8Array): Promise<number | null> => {
  if (name.toLowerCase().endsWith(".wav")) {
    const ms = wavDurationMs(bytes);
    if (ms !== null) {
      return ms;
    }
  }
  try {
    const { ALL_FORMATS, BufferSource, Input } = await import("mediabunny");
    const input = new Input({ formats: ALL_FORMATS, source: new BufferSource(bytes) });
    try {
      const seconds = await input.computeDuration();
      return Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * 1000) : null;
    } finally {
      input.dispose();
    }
  } catch {
    return null;
  }
};

/** Writes files below `destDir`, refusing any path that would land outside it. */
export const writePackageFiles = (files: PackageFiles, names: string[], destDir: string, overrides: Record<string, Uint8Array> = {}): void => {
  const root = resolve(destDir);
  for (const name of names) {
    const target = resolve(root, name);
    if (target !== root && !target.startsWith(root + sep)) {
      throw new ZipError("unsafe-path", `Refusing to write "${name}" outside the destination folder.`);
    }
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, overrides[name] ?? (files.get(name) as Uint8Array));
  }
};
