import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { layout } from "../src/compositions/redis/geometry";
import { redisConfig, sections } from "../src/compositions/redis/config";
import { plan } from "../src/compositions/redis/timeline";
import {
  anchorsFrom,
  SEGMENT_IDS,
} from "../src/compositions/csrVsSsr/timeline";
import { pagesToCues } from "../src/compositions/csrVsSsr/captionPages";
import { msToFrames, msToFramesCeil } from "../src/lib/frames";
import { wavDurationMs } from "../src/lib/narration/audioProbe";
import { stageBottom } from "../src/config/spacing";
const boxes = Object.values(layout);
for (const [i, a] of boxes.entries()) {
  assert(
    a.x >= 72 && a.x + a.w <= 952 && a.y >= 220 && a.y + a.h <= stageBottom(4),
  );
  for (const b of boxes.slice(i + 1))
    assert(
      a.x + a.w <= b.x ||
        b.x + b.w <= a.x ||
        a.y + a.h <= b.y ||
        b.y + b.h <= a.y,
    );
}
assert.equal(redisConfig.showProgress, false);
const folder = "public/private/redis-explained-v2/";
const json = (name: string) =>
  JSON.parse(readFileSync(folder + name + ".json", "utf8"));
if (existsSync(folder + "timing.json")) {
  const doc = json("timing");
  assert.equal(redisConfig.narration?.package, "private/redis-explained-v2");
  assert.equal(doc.projectId, "redis-explained-v2");
  assert.equal(doc.pauses.length, 24);
  const pages = json("caption-pages");
  assert.equal(pages.audioSha256, doc.audio.metadata.sha256);
  const cues = pagesToCues(doc.segments, pages);
  const duration = wavDurationMs(readFileSync(folder + "narration.wav"));
  assert(duration && duration === doc.audio.durationMs);
  const total = msToFramesCeil(
    duration + 1000 * (redisConfig.narration?.tailSec ?? 0),
    30,
  );
  assert.equal(total, 7421);
  const segments = doc.segments.map(
    (s: { id: string; sceneId: string; startMs: number; endMs: number }) => ({
      ...s,
      from: msToFrames(s.startMs, 30),
      to: msToFrames(s.endMs, 30),
    }),
  );
  assert.deepEqual(
    segments.map((s: { id: string }) => s.id),
    SEGMENT_IDS,
  );
  assert.deepEqual(
    [...new Set(segments.map((s: { sceneId: string }) => s.sceneId))],
    sections,
  );
  const {
    moves,
    at,
    store,
    refresh,
    change,
    updated,
    attempts,
    outro,
    refreshedResponse,
  } = plan(
    anchorsFrom(
      { narration: { segments } as never, cues, durationInFrames: total },
      30,
    ),
  );
  const boundaries = [1, 3, 7, 9, 15, 19, 23].map((n) => at(n));
  assert.deepEqual(boundaries, [0, 579, 1780, 2545, 4646, 5537, 6628]);
  console.log("V2 scene starts", boundaries);
  const route = (start: number, end: number) =>
    moves
      .filter((m) => m.start >= start && m.start < end)
      .map((m) => m.link + (m.back ? "<" : ">") + m.label);
  const miss = [
    "web>GET",
    "redis>GET",
    "redis<∅",
    "db>SQL",
    "db<Data",
    "redis>SET",
    "web<OK",
  ];
  assert.deepEqual(route(at(9), at(11)), miss);
  assert.deepEqual(route(at(11), at(13)), [
    "web>GET",
    "redis>GET",
    "redis<Data",
    "web<OK",
  ]);
  assert.deepEqual(route(at(14), change), miss);
  assert(
    store < at(11) && refresh < change && change < updated && updated < at(15),
  );
  assert(refresh < refreshedResponse && refreshedResponse < change);
  assert.equal(outro, segments.at(-1).to);
  assert.equal(total - outro, 36);
  assert.equal(attempts.length, 6);
  assert(attempts[5] + 32 < at(18));
  assert.equal(pages.pages.length, 68);
  for (const [i, segment] of segments.entries()) {
    assert.equal(
      segment.sceneId,
      sections[boundaries.filter((frame) => frame <= segment.from).length - 1],
    );
    if (i) assert(segment.from > segments[i - 1].to);
  }
  assert.equal(route(at(17), at(18)).filter((x) => x === "redis>+1").length, 6);
  for (const [i, m] of moves.entries())
    assert(
      m.start + m.duration <= (moves[i + 1]?.start ?? segments.at(-1).to),
      "packet order " + i,
    );
  assert(cues.every((c) => c.endMs - c.startMs >= 1200));
  console.log(
    "Redis verified",
    cues.length,
    "pages",
    moves.length,
    "packets",
    total,
    "frames",
  );
} else console.log("Redis layout verified. Private narration checks skipped.");
