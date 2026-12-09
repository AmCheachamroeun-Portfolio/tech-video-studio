#!/usr/bin/env node
// Diagnoses "Target closed" / headless Chrome render failures, step by step. Changes nothing unless
// you pass --reinstall-browser (which only deletes Remotion's own browser cache, then re-downloads it).
// Usage:  npm run render:doctor
//         npm run render:doctor -- --reinstall-browser
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "out");
const args = new Set(process.argv.slice(2));
const run = (cmd, a, opts = {}) =>
  spawnSync(cmd, a, { cwd: root, encoding: "utf8", timeout: opts.timeout ?? 120_000, env: { ...process.env, FORCE_COLOR: "0" } });
const tail = (text, n = 12) => (text ?? "").trim().split("\n").slice(-n).join("\n");
const npx = process.platform === "win32" ? "npx.cmd" : "npx";
let problems = 0;
const section = (t) => console.log(`\n── ${t}`);
const ok = (t) => console.log(`  ok    ${t}`);
const bad = (t) => {
  problems += 1;
  console.log(`  FAIL  ${t}`);
};

section("Environment");
console.log(`  node ${process.version}, ${process.platform}/${process.arch}`);
if (process.platform === "darwin") {
  const sys = run("sysctl", ["-n", "sysctl.proc_translated"]);
  if (sys.stdout?.trim() === "1") {
    bad("Node is running under Rosetta (x64 on Apple silicon). Use a native arm64 Node.");
  } else {
    ok("Node is native");
  }
  const ver = run("sw_vers", ["-productVersion"]);
  console.log(`  macOS ${ver.stdout?.trim()}`);
}
const freeMem = run(process.platform === "darwin" ? "vm_stat" : "free", process.platform === "darwin" ? [] : ["-m"]);
console.log(tail(freeMem.stdout, 3));

if (args.has("--reinstall-browser")) {
  section("Reinstalling Remotion's browser cache");
  rmSync(join(root, "node_modules/.remotion"), { recursive: true, force: true });
  const r = run(npx, ["remotion", "browser", "ensure", "--log=verbose"], { timeout: 600_000 });
  console.log(tail(r.stdout + r.stderr, 10));
}

section("Browser binary");
const cache = join(root, "node_modules/.remotion/chrome-headless-shell");
let binary = null;
if (existsSync(cache)) {
  const walk = (d) =>
    readdirSync(d).flatMap((n) => {
      const p = join(d, n);
      return statSync(p).isDirectory() ? walk(p) : n === "chrome-headless-shell" ? [p] : [];
    });
  binary = walk(cache)[0] ?? null;
}
if (!binary) {
  bad("No chrome-headless-shell in node_modules/.remotion. Run: npx remotion browser ensure");
} else {
  console.log(`  ${binary}`);
  const file = run("file", [binary]);
  console.log(`  ${tail(file.stdout, 1)}`);
  const v = run(binary, ["--version"], { timeout: 20_000 });
  if (v.status === 0) {
    ok(`launches: ${v.stdout.trim()}`);
  } else {
    bad(`--version failed (status ${v.status}, signal ${v.signal}). ${tail(v.stderr, 4)}`);
  }
  if (process.platform === "darwin") {
    const x = run("xattr", ["-l", binary]);
    console.log(`  quarantine attributes: ${x.stdout.includes("quarantine") ? "PRESENT (remove with: xattr -dr com.apple.quarantine <folder>)" : "none"}`);
    const c = run("codesign", ["-v", binary]);
    console.log(`  codesign: ${c.status === 0 ? "valid" : tail(c.stderr, 2)}`);
  }
}

section("Smoke render (RenderSmoke: one div, no fonts, no video)");
mkdirSync(out, { recursive: true });
const attempts = [
  { name: "defaults", flags: [] },
  { name: "concurrency=1", flags: ["--concurrency=1"] },
  { name: "gl=angle", flags: ["--concurrency=1", "--gl=angle"] },
  { name: "gl=swangle", flags: ["--concurrency=1", "--gl=swangle"] },
  { name: "chrome-for-testing", flags: ["--concurrency=1", "--chrome-mode=chrome-for-testing"] },
];
let working = null;
for (const attempt of attempts) {
  const r = run(npx, ["remotion", "still", "src/index.ts", "RenderSmoke", join(out, "doctor-smoke.png"), "--log=verbose", ...attempt.flags], { timeout: 300_000 });
  const text = `${r.stdout}\n${r.stderr}`;
  if (r.status === 0 && existsSync(join(out, "doctor-smoke.png"))) {
    ok(`${attempt.name}: rendered out/doctor-smoke.png`);
    working = attempt;
    break;
  }
  bad(`${attempt.name}: ${/Target closed/.test(text) ? "Target closed" : "failed"}`);
  console.log(tail(text, 6).replace(/^/gm, "        "));
}

section("Result");
if (working) {
  console.log(`  Smoke render works with: ${working.name}.`);
  console.log(`  Try: npm run render:demo:v2${working.flags.length ? " -- " + working.flags.join(" ") : ""}`);
} else {
  console.log("  The browser cannot render even a one-div page, so this is the browser / machine, not the video code.");
  console.log("  Next steps:");
  console.log("   1. npm run render:doctor -- --reinstall-browser");
  console.log("   2. Make sure no VPN / security tool blocks child processes; free memory; reboot.");
  console.log("   3. Point Remotion at an installed Chrome:  npx remotion render ... --browser-executable=\"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome\"");
  console.log("   4. Open an issue at github.com/remotion-dev/remotion with this output.");
}
process.exit(working ? 0 : 1);
