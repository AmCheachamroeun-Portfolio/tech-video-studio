#!/usr/bin/env node
// Prints real stream info of a rendered video with ffprobe and checks it.
// Usage: npm run probe -- out/tech-studio-demo.mp4 [--size 1080x1920] [--fps 30] [--seconds 15] [--audio required]
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--")) ?? "out/tech-studio-demo.mp4";
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
if (!existsSync(file)) {
  console.error(`ERROR ${file} does not exist`);
  process.exit(1);
}
const json = JSON.parse(
  execFileSync(
    "ffprobe",
    ["-v", "error", "-show_format", "-show_streams", "-of", "json", file],
    { encoding: "utf8" },
  ),
);
const v = json.streams.find((s) => s.codec_type === "video");
const a = json.streams.find((s) => s.codec_type === "audio");
const [num, den] = (v?.r_frame_rate ?? "0/1").split("/").map(Number);
const fps = num / den;
const seconds3 = (s) => (s?.duration === undefined ? null : Number(s.duration));
const report = {
  file,
  sizeBytes: Number(json.format.size),
  container: json.format.format_name,
  durationSec: Number(json.format.duration),
  video: v && { codec: v.codec_name, profile: v.profile, width: v.width, height: v.height, fps, frames: Number(v.nb_frames ?? 0), durationSec: seconds3(v), pixFmt: v.pix_fmt },
  audio: a ? { codec: a.codec_name, sampleRate: a.sample_rate, channels: a.channels, durationSec: seconds3(a) } : "none (silent video)",
  audioMinusVideoMs: v && a && v.duration && a.duration ? Math.round((Number(a.duration) - Number(v.duration)) * 1000) : null,
};
console.log(JSON.stringify(report, null, 2));

const problems = [];
if (!v) problems.push("no video stream");
if (v && v.codec_name !== "h264") problems.push(`video codec is ${v.codec_name}, expected h264`);
const size = opt("size", "1080x1920");
if (v && `${v.width}x${v.height}` !== size) problems.push(`size is ${v.width}x${v.height}, expected ${size}`);
if (v && Math.abs(fps - Number(opt("fps", "30"))) > 0.01) problems.push(`fps is ${fps}, expected ${opt("fps", "30")}`);
const seconds = opt("seconds", undefined);
if (seconds && Math.abs(report.durationSec - Number(seconds)) > 0.1) problems.push(`duration is ${report.durationSec}s, expected ${seconds}s`);
if (!a && opt("audio", undefined) === "required") problems.push("no audio stream");
if (report.audioMinusVideoMs !== null && Math.abs(report.audioMinusVideoMs) > 100) problems.push(`audio and video lengths differ by ${report.audioMinusVideoMs} ms`);
if (a && a.codec_name !== "aac") problems.push(`audio codec is ${a.codec_name}, expected aac`);
if (problems.length) {
  console.error(problems.map((p) => `ERROR ${p}`).join("\n"));
  process.exit(1);
}
console.log("\nVideo OK");
