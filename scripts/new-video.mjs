#!/usr/bin/env node
// Scaffolds a new video: src/compositions/<id>/ and public/videos/<id>/.
// Usage: npm run new-video -- csr-vs-ssr "CSR vs SSR"
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [id, ...titleParts] = process.argv.slice(2);
if (!id || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
  console.error('Usage: npm run new-video -- <kebab-case-id> "Video title"');
  process.exit(1);
}
const title = titleParts.join(" ") || id;
const pascal = id.split("-").map((p) => p[0].toUpperCase() + p.slice(1)).join("");
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, "src/compositions", id);
const assets = join(root, "public/videos", id);
if (existsSync(dir)) {
  console.error(`src/compositions/${id} already exists. Nothing was changed.`);
  process.exit(1);
}
mkdirSync(dir, { recursive: true });
mkdirSync(assets, { recursive: true });
writeFileSync(join(assets, ".gitkeep"), "");
writeFileSync(
  join(assets, "README.md"),
  `# ${title}\n\nDrop narration here (git-ignored): \`narration.wav\` or \`narration.mp3\`, plus optional\n\`subtitles.srt\` / \`subtitles.vtt\` / \`subtitles.json\` and \`scenes.json\`.\nSee docs/NARRATION.md.\n`,
);
writeFileSync(
  join(dir, "config.ts"),
  `import { PORTRAIT } from "../../config/formats";
import { defaultTheme } from "../../config/theme";
import type { VideoConfig } from "../../types/video";

export const ${pascal.charAt(0).toLowerCase() + pascal.slice(1)}Config: VideoConfig = {
  id: "${id}",
  title: ${JSON.stringify(title)},
  description: "",
  width: PORTRAIT.width,
  height: PORTRAIT.height,
  fps: PORTRAIT.fps,
  theme: defaultTheme,
  outputFileName: "${id}.mp4",
  showProgress: true,
  // Uncomment when narration exists in public/videos/${id}/:
  // narration: { file: "videos/${id}/narration.wav", manifestFile: "videos/${id}/scenes.json" },
  // captions: { language: "mixed", file: "videos/${id}/subtitles.srt", keywords: [] },
  scenes: [
    { id: "intro", name: "Intro", type: "intro", durationSec: 4 },
    { id: "outro", name: "Outro", type: "outro", durationSec: 4 },
  ],
};
`,
);
writeFileSync(
  join(dir, "scenes.tsx"),
  `import React from "react";
import { AbsoluteFill } from "remotion";
import { AnimatedText } from "../../components/typography/AnimatedText";
import type { SceneComponentProps, SceneRegistry } from "../../types/video";

const Intro: React.FC<SceneComponentProps> = () => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: 90 }}>
    <AnimatedText text=${JSON.stringify(title)} size={104} weight={800} align="center" />
  </AbsoluteFill>
);

const Outro: React.FC<SceneComponentProps> = () => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: 90 }}>
    <AnimatedText text="Summary" size={104} weight={800} align="center" />
  </AbsoluteFill>
);

export const ${pascal.charAt(0).toLowerCase() + pascal.slice(1)}Scenes: SceneRegistry = { intro: Intro, outro: Outro };
`,
);
writeFileSync(
  join(dir, `${pascal}.tsx`),
  `import React from "react";
import { TechVideo } from "../../components/layouts/TechVideo";
import type { TechVideoProps } from "../../types/video";
import { ${pascal.charAt(0).toLowerCase() + pascal.slice(1)}Scenes } from "./scenes";

export const ${pascal}: React.FC<TechVideoProps> = (props) => (
  <TechVideo {...props} registry={${pascal.charAt(0).toLowerCase() + pascal.slice(1)}Scenes} />
);
`,
);
console.log(`Created src/compositions/${id}/ and public/videos/${id}/

Register it in src/Root.tsx:

  import { ${pascal.charAt(0).toLowerCase() + pascal.slice(1)}Config } from "./compositions/${id}/config";
  import { ${pascal} } from "./compositions/${id}/${pascal}";

  <Composition
    id="${pascal}"
    component={${pascal}}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={300}
    defaultProps={{ config: ${pascal.charAt(0).toLowerCase() + pascal.slice(1)}Config }}
    calculateMetadata={calculateTechVideoMetadata}
  />
`);
