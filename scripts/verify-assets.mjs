#!/usr/bin/env node
// Verifies bundled fonts, git ignores and narration assets. No dependencies.
// Usage: npm run verify:assets
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const warnings = [];
const ok = (msg) => console.log(`  ok    ${msg}`);

const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
};

console.log("Fonts");
for (const file of [
  "Inter-Variable-latin.woff2",
  "KantumruyPro-Variable-latin.woff2",
  "KantumruyPro-Variable-khmer.woff2",
  "JetBrainsMono-Variable-latin.woff2",
]) {
  const p = join(root, "public/fonts", file);
  if (!existsSync(p)) errors.push(`Missing font: public/fonts/${file}`);
  else if (statSync(p).size < 10_000) errors.push(`Font looks truncated: public/fonts/${file}`);
  else ok(`public/fonts/${file}`);
}
for (const file of ["Inter-OFL.txt", "KantumruyPro-OFL.txt", "JetBrainsMono-OFL.txt"]) {
  if (!existsSync(join(root, "public/fonts/licenses", file))) errors.push(`Missing licence: public/fonts/licenses/${file}`);
}

console.log("Asset references in src/");
const srcFiles = walk(join(root, "src")).filter((f) => /\.(ts|tsx)$/.test(f));
const refPattern = /["'`]((?:[\w.-]+\/)*[\w. -]+\.(?:wav|mp3|m4a|srt|vtt|json|woff2|png|jpg|svg|mp4))["'`]/g;
const seen = new Set();
for (const file of srcFiles) {
  const text = readFileSync(file, "utf8");
  for (const m of text.matchAll(refPattern)) {
    const ref = m[1];
    if (seen.has(ref) || ref.startsWith(".") || ref.includes("package")) continue;
    seen.add(ref);
    if (!/^(fonts|videos|shared)\//.test(ref)) continue;
    if (existsSync(join(root, "public", ref))) ok(`public/${ref}`);
    else {
      const isAudio = /\.(wav|mp3|m4a)$/.test(ref);
      (isAudio ? warnings : errors).push(
        `${relative(root, file)} references public/${ref}, which does not exist${isAudio ? " (awaiting audio: the video renders silent)" : ""}`,
      );
    }
  }
}

console.log("Audio in public/");
let ffprobe = true;
try {
  execFileSync("ffprobe", ["-version"], { stdio: "ignore" });
} catch {
  ffprobe = false;
  warnings.push("ffprobe not found on PATH: audio durations were not checked");
}
const audio = walk(join(root, "public")).filter((f) => /\.(wav|mp3|m4a)$/i.test(f));
if (audio.length === 0) console.log("  none  (no narration imported yet)");
for (const file of audio) {
  if (!ffprobe) break;
  try {
    const out = execFileSync(
      "ffprobe",
      ["-v", "error", "-show_entries", "format=duration:stream=codec_name,sample_rate,channels", "-of", "json", file],
      { encoding: "utf8" },
    );
    const info = JSON.parse(out);
    const seconds = Number(info.format?.duration);
    if (!(seconds > 0)) throw new Error("no duration");
    const s = info.streams?.[0] ?? {};
    ok(`${relative(root, file)}  ${seconds.toFixed(2)}s  ${s.codec_name} ${s.sample_rate}Hz ${s.channels}ch`);
  } catch (e) {
    errors.push(`${relative(root, file)} could not be probed: ${e.message}`);
  }
}

console.log("Scene manifests in public/videos/");
for (const file of walk(join(root, "public/videos")).filter((f) => /manifest.*\.json$|scenes\.json$/.test(f))) {
  try {
    const json = JSON.parse(readFileSync(file, "utf8"));
    const scenes = json.scenes ?? [];
    let last = -1;
    for (const s of scenes) {
      if (!(s.endSec > s.startSec) || s.startSec < last - 1e-6) throw new Error(`scene "${s.id}" has invalid or overlapping times`);
      last = s.endSec;
    }
    ok(`${relative(root, file)}  ${scenes.length} scenes, timing: ${json.timing ?? "actual"}`);
  } catch (e) {
    errors.push(`${relative(root, file)}: ${e.message}`);
  }
}

console.log("Presenter image sets (public/presenters/<name>/<pose>.png|webp)");
const POSES = ["neutral", "thinking", "pointLeft", "pointRight", "pointUp", "explaining", "surprised", "confused", "happy", "confident"];
const presentersDir = join(root, "public/presenters");
if (!existsSync(presentersDir)) {
  ok("none (the built-in SVG placeholder presenter is used)");
} else {
  for (const name of readdirSync(presentersDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)) {
    const files = readdirSync(join(presentersDir, name));
    const have = POSES.filter((p) => files.some((f) => f === `${p}.png` || f === `${p}.webp`));
    if (!have.includes("neutral")) errors.push(`public/presenters/${name} has no neutral.png/.webp (required fallback pose)`);
    else ok(`${name}: ${have.length}/${POSES.length} poses` + (have.length < POSES.length ? ` (missing poses fall back to neutral: ${POSES.filter((p) => !have.includes(p)).join(", ")})` : ""));
  }
}

console.log("Git ignore");
const ignore = existsSync(join(root, ".gitignore")) ? readFileSync(join(root, ".gitignore"), "utf8") : "";
for (const needle of ["out", "public/videos/**/*.wav", "public/videos/**/*.mp3"]) {
  if (ignore.split("\n").some((l) => l.trim() === needle)) ok(`.gitignore has ${needle}`);
  else errors.push(`.gitignore is missing "${needle}"`);
}

for (const w of warnings) console.warn(`warn  ${w}`);
for (const e of errors) console.error(`ERROR ${e}`);
console.log(errors.length === 0 ? "\nAssets OK" : `\n${errors.length} problem(s)`);
process.exit(errors.length === 0 ? 0 : 1);
