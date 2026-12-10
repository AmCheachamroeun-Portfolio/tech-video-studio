/**
 * Imports a narration package (folder or .zip) into public/videos/<id>/ (or --out <dir>/<id>/).
 * Private narration (a personal or cloned voice) goes to the git-ignored folder: --out public/private
 *
 *   npm run narration:import -- <folder-or-zip> [--id <video-id>] [--out public/videos] [--force] [--dry-run]
 *
 * Nothing is written unless the whole package validates. See docs/NARRATION_FORMAT.md.
 */
import { existsSync } from "node:fs";
import { basename, relative, resolve, sep } from "node:path";
import { narrationToDocument } from "../src/lib/narration/normalize";
import { importNarrationPackage, packageContents } from "../src/lib/narration/package";
import { formatIssues } from "../src/lib/narration/types";
import { measureAudioMsNode, readPackageSource, sha256Hex, writePackageFiles } from "./lib/packageIO";
import { ZipError } from "./lib/zip";

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const value = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const source = args.find((a, i) => !a.startsWith("--") && !(i > 0 && ["--id", "--out"].includes(args[i - 1])));

const slug = (text: string): string =>
  text
    .toLowerCase()
    .replace(/\.zip$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64) || "narration";

const main = async (): Promise<number> => {
  if (!source) {
    console.error("Usage: npm run narration:import -- <folder-or-zip> [--id <video-id>] [--out public/videos] [--force] [--dry-run]");
    return 2;
  }
  let loaded;
  try {
    loaded = readPackageSource(resolve(source));
  } catch (e) {
    console.error(`Cannot read the package: ${(e as Error).message}${e instanceof ZipError ? ` [${e.code}]` : ""}`);
    return 1;
  }
  const idFlag = value("id");
  const report = await importNarrationPackage(loaded.files, {
    fallbackProjectId: slug(idFlag ?? basename(resolve(source))),
    measureAudioMs: measureAudioMsNode,
    sha256: sha256Hex,
  });
  console.log(`Package: ${source} (${loaded.kind}, ${loaded.files.size} files)`);
  if (report.ignoredMetadata.length > 0) {
    console.log(`Ignored ${report.ignoredMetadata.length} macOS metadata file(s) (__MACOSX, .DS_Store, ._*).`);
  }
  if (!report.ok || !report.narration) {
    console.error(formatIssues("\nNOT IMPORTED: the package has errors.", report.issues));
    return 1;
  }
  const n = report.narration;
  const id = idFlag ?? n.projectId;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
    console.error(`Invalid video id "${id}": use lowercase letters, digits and single hyphens.`);
    return 1;
  }
  const dest = resolve(value("out") ?? "public/videos", id);
  const warnings = report.issues.filter((i) => i.severity === "warning");
  console.log(`Narration "${n.title}" (${n.language}, source: ${n.source}): ${n.segments.length} segments, ${n.pauses.length} pauses, audio ${n.audio.durationMs} ms${report.measuredAudioMs !== null ? ` (measured ${report.measuredAudioMs} ms)` : ""}.`);
  console.log(`Audio checksum (SHA-256): ${report.checksum === "verified" ? "verified" : "not declared by the package"}.`);
  if (warnings.length > 0) {
    console.log(formatIssues(`\n${warnings.length} warning(s):`, warnings));
  }
  if (flag("dry-run")) {
    console.log(`\nDry run: would import ${report.files.length} files into ${dest}`);
    return 0;
  }
  if (existsSync(dest) && !flag("force")) {
    console.error(`\nNot imported: ${dest} already exists. Use --force to overwrite the package files.`);
    return 1;
  }
  const overrides: Record<string, Uint8Array> = {};
  const names = [...report.files];
  if (n.source !== "contract") {
    // Legacy and caption-only packages are converted to the canonical contract file. Only what the
    // source really contained is kept: no invented scene ids or word timing.
    const doc = narrationToDocument({ ...n, projectId: id }, report.audioFile as string, { name: "tech-video-studio narration:import", version: "1.0.0" });
    overrides["timing.json"] = new TextEncoder().encode(`${JSON.stringify(doc, null, 2)}\n`);
    if (!names.includes("timing.json")) {
      names.push("timing.json");
    }
    console.log(`\nConverted ${n.source} input to the narration contract (timing.json).`);
  }
  // report.files are package-relative, so write from the same filtered, root-stripped view.
  writePackageFiles(packageContents(loaded.files), names, dest, overrides);
  const shown = relative(process.cwd(), dest).split(sep).join("/") || ".";
  console.log(`\nImported ${names.length} files into ${shown}`);
  const fromPublic = relative(resolve("public"), dest).split(sep).join("/");
  if (!fromPublic.startsWith("..")) {
    console.log(`Use it in a video config:\n  narration: { package: "${fromPublic}" }`);
  }
  return 0;
};

main().then(
  (code) => {
    process.exitCode = code;
  },
  (e: Error) => {
    console.error(`Unexpected failure: ${e.message}`);
    process.exitCode = 1;
  },
);
