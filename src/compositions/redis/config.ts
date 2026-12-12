import type { CalculateMetadataFunction } from "remotion";
import { PORTRAIT } from "../../config/formats";
import { EXPLAINER_SAFE_AREA } from "../../config/spacing";
import { mintEmeraldTheme } from "../../config/theme";
import { fetchStaticText } from "../../lib/audio";
import { calculateTechVideoMetadata } from "../../lib/metadata";
import type { TechVideoProps, VideoConfig } from "../../types/video";
import { pagesToCues } from "../csrVsSsr/captionPages";

const folder = "private/redis-explained-v2";
export const sections = [
  "hook",
  "the-problem",
  "what-is-redis",
  "how-redis-works",
  "where-we-use-redis",
  "can-redis-replace-a-database",
  "key-takeaway",
];
export const redisConfig: VideoConfig = {
  id: "redis-explained",
  title: "Why Do We Need Redis?",
  description: "Redis caching and application data",
  width: PORTRAIT.width,
  height: PORTRAIT.height,
  fps: PORTRAIT.fps,
  theme: mintEmeraldTheme,
  outputFileName: "redis-explained.mp4",
  showProgress: false,
  narration: { package: folder, tailSec: 1.2 },
  defaultTransition: { kind: "none" },
  scenes: sections.map((id, i) => ({
    id,
    name: id,
    type: "stage",
    durationSec: [19.315, 40.008, 25.519, 70.033, 29.694, 36.372, 25.22][i],
  })),
  guide: { safeArea: EXPLAINER_SAFE_AREA, zones: [] },
  captions: {
    language: "mixed",
    variant: "plain",
    fontSize: 46,
    weight: 600,
    bottom: EXPLAINER_SAFE_AREA.bottom,
    keepKeywordsTogether: true,
    keywords: [
      "Redis",
      "Database",
      "RAM",
      "Backend",
      "Cache Miss",
      "Cache Hit",
      "TTL",
      "Caching",
      "OTP",
      "Session Storage",
      "Rate Limiting",
      "PostgreSQL",
      "MySQL",
    ],
  },
};
export const calculateRedisMetadata: CalculateMetadataFunction<
  TechVideoProps
> = async (options) => {
  const base = await calculateTechVideoMetadata(options);
  const resolved = base.props?.resolved;
  if (!resolved?.narration) return base;
  const file = await fetchStaticText(folder + "/caption-pages.json");
  if (!file) throw new Error("Run npm run captions:redis with NumPy installed");
  const pages = JSON.parse(file);
  if (pages.projectId !== "redis-explained-v2")
    throw new Error("Redis V2 caption package required");
  const cues = pagesToCues(resolved.cues, pages, resolved.narration.introMs);
  return {
    ...base,
    props: { ...options.props, resolved: { ...resolved, cues } },
  };
};
